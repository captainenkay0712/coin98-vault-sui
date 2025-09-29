module coin98_vault_sui::fees {
    use sui::balance;
    use sui::event;
    use sui::sui::SUI;
    use sui::coin;

    const ERROR_INVALID_REWARD_AMOUNT: u64 = 201;

    public struct FeeUpdated has copy, drop {
        fee: u64,
    }

    public struct OwnerRewardUpdate has copy, drop {
        owner_reward: u64,
    }

    public struct Fees has key, store {
        id: object::UID,
        
        fee: u64,
        owner_reward: u64,

        fee_pool: balance::Balance<SUI>,
    }

    // HELPER
    public(package) fun address_of(fees: &Fees): address {
        object::uid_to_address(&fees.id)
    }

    // MAIN LOGIC READER
    public(package) fun fee(fees: &Fees): u64 {
        fees.fee
    }

    public(package) fun owner_reward(fees: &Fees): u64 {
        fees.owner_reward
    }

    public(package) fun remaining_fee_balance(fees: &Fees): u64 {
        balance::value(&fees.fee_pool)
    }

    // MAIN LOGIC WRITER
    public(package) fun new(ctx: &mut TxContext): address {
        let object_id = object::new(ctx);
        let addr = object::uid_to_address(&object_id);

        let fees = Fees {
            id: object_id,
            fee: 0,
            owner_reward: 0,
            fee_pool: balance::zero<SUI>(),
        };

        transfer::share_object(fees);

        addr
    }

    public(package) fun set_fees(fees: &mut Fees, fee: u64, reward: u64) {
        assert!(fee >= reward, ERROR_INVALID_REWARD_AMOUNT);

        fees.fee = fee;
        fees.owner_reward = reward;

        event::emit(FeeUpdated { fee: fee });
        event::emit(OwnerRewardUpdate { owner_reward: reward });
    }

    public(package) fun deposit_fee(fees: &mut Fees, fee_coin: coin::Coin<SUI>) {
        let deposit_coin = coin::into_balance(fee_coin);
        balance::join(&mut fees.fee_pool, deposit_coin);
    }

    public(package) fun withdraw_fee(fees: &mut Fees, destination: address, amount: u64, ctx: &mut TxContext) {
        let withdraw_coin = balance::split(&mut fees.fee_pool, amount);
        let withdraw_coin = coin::from_balance(withdraw_coin, ctx);
        transfer::public_transfer(withdraw_coin, destination);
    }
}