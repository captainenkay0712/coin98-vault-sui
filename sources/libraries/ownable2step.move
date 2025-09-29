module coin98_vault_sui::ownable2step {
    use coin98_vault_sui::constant;
    use sui::event;

    const ERROR_OWNABLE_INVALID_OWNER: u64 = 101;
    const ERROR_OWNABLE_INVALID_PENDING_OWNER: u64 = 102;

    public struct Ownable has key, store {
        id: object::UID,
        owner: address,
        pending_owner: address,
    }

    public struct OwnershipTransferStarted has copy, drop {
        previous_owner: address,
        new_owner: address,
    }

    public struct OwnershipTransferred has copy, drop {
        previous_owner: address,
        new_owner: address,
    }

    public fun new(owner: address, ctx: &mut TxContext): Ownable {
        Ownable { 
            id: object::new(ctx),
            owner,
            pending_owner: constant::zero_address() 
        }
    }

    fun internal_transfer_ownership(obj: &mut Ownable, new_owner: address) {
        let old_owner: address = obj.owner;
        obj.owner = new_owner;
        obj.pending_owner = constant::zero_address();
        event::emit(OwnershipTransferred { previous_owner: old_owner, new_owner });
    }

    public fun owner_of(obj: &Ownable): address {
        obj.owner
    }

    public fun pending_owner_of(obj: &Ownable): address {
        obj.pending_owner
    }

    public(package) fun assert_only_owner(obj: &Ownable, sender: address) {
        assert!(obj.owner == sender, ERROR_OWNABLE_INVALID_OWNER);
    }

    public(package) fun transfer_ownership(obj: &mut Ownable, new_owner: address, ctx: &TxContext) {
        assert_only_owner(obj, tx_context::sender(ctx));
        obj.pending_owner = new_owner;

        event::emit(OwnershipTransferStarted { previous_owner: obj.owner, new_owner });
    }

    public(package) fun accept_ownership(obj: &mut Ownable, ctx: &TxContext) {
        let sender: address = tx_context::sender(ctx);
        assert!(obj.pending_owner == sender, ERROR_OWNABLE_INVALID_PENDING_OWNER);

        internal_transfer_ownership(obj, sender);
    }

    public(package) fun renounce_ownership(obj: &mut Ownable, ctx: &TxContext) {
        assert_only_owner(obj, tx_context::sender(ctx));
        
        internal_transfer_ownership(obj, constant::zero_address());
    }
}