module coin98_vault_sui::factory{
    use coin98_vault_sui::fees;
    use coin98_vault_sui::ownable2step;
    use coin98_vault_sui::vault;
    use coin98_vault_sui::root;

    use sui::event;

    const ERROR_INVALID_FEES: u64 = 301;

    public struct Factory has key, store {
        id: object::UID,
        ownable: ownable2step::Ownable,

        fees: address,
        vaults: vector<address>,
    }

    // EVENT
    public struct Created has copy, drop {
        vault_address: address,
        owner: address,
    }

    // ASSERT
    fun assert_valid_fees(factory: &Factory, fees: &fees::Fees) {
        assert!(factory.fees == fees::address_of(fees), ERROR_INVALID_FEES);
    }

    // MAIN LOGIC READER
    public fun fee(factory: &Factory, fees: &fees::Fees): u64 {
        assert_valid_fees(factory, fees);
        fees::fee(fees)
    }

    public fun owner_reward(factory: &Factory, fees: &fees::Fees): u64 {
        assert_valid_fees(factory, fees);
        fees::owner_reward(fees)
    }

    public fun vaults(factory: &Factory): &vector<address> { 
        &factory.vaults 
    }

    public fun remaining_fee_balance(factory: &Factory, fees: &fees::Fees): u64 {
        assert_valid_fees(factory, fees);
        fees::remaining_fee_balance(fees)
    }

    // MAIN LOGIC WRITER
    public fun create_factory(owner: address, ctx: &mut TxContext): address {
        root::assert_only_root(tx_context::sender(ctx));

        let fees = fees::new(ctx);

        let object_id = object::new(ctx);
        let addr = object::uid_to_address(&object_id);
        
        let factory = Factory {
            id: object_id,
            ownable: ownable2step::new(owner, ctx),
            fees: fees,
            vaults: vector::empty<address>(),
        };

        transfer::share_object(factory);

        addr
    }

    public fun create_vault(factory: &mut Factory, owner: address, ctx: &mut TxContext): address {
        let vault_address = vault::new(owner, factory.fees, ctx);
        
        factory.vaults.push_back(vault_address);

        event::emit(Created { vault_address, owner });

        vault_address
    }

    public fun set_fee(
        factory: &mut Factory, 
        fees: &mut fees::Fees, 
        fee: u64, 
        reward: u64,
        ctx: &mut TxContext
    ) {
        assert_valid_fees(factory, fees);
        ownable2step::assert_only_owner(&factory.ownable, tx_context::sender(ctx));

        fees::set_fees(fees, fee, reward);
    }

    public fun withdraw(
        factory: &Factory, 
        fees: &mut fees::Fees,
        destination: address,
        amount: u64,
        ctx: &mut TxContext
    ) {
        assert_valid_fees(factory, fees);
        ownable2step::assert_only_owner(&factory.ownable, tx_context::sender(ctx));

        fees::withdraw_fee(fees, destination, amount, ctx);
    }

    // OWNABLE
    public fun transfer_ownership(factory: &mut Factory, new_owner: address, ctx: &mut TxContext) {
        ownable2step::transfer_ownership(&mut factory.ownable, new_owner, ctx);
    }

    public fun accept_ownership(factory: &mut Factory, ctx: &mut TxContext) {
        ownable2step::accept_ownership(&mut factory.ownable, ctx);
    }

    public fun owner(factory: &Factory): address {
        ownable2step::owner_of(&factory.ownable)
    }

    public fun pending_owner(factory: &Factory): address {
        ownable2step::pending_owner_of(&factory.ownable)
    }
}
