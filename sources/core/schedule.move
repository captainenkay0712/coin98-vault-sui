module coin98_vault_sui::schedule {
    use coin98_vault_sui::shared;

    use std::bcs;
    use std::type_name;

    use sui::balance;
    use sui::coin;
    use sui::dynamic_field;
    use sui::hash;

    const ERROR_EVENT_MISSMATCH_TYPE: u64 = 501;
    const ERROR_EVENT_INVALID_ROOT_LEN: u64 = 502;
    const ERROR_EVENT_INVALID_PROOF: u64 = 503;
    const ERROR_EVENT_INVALID_INDEX: u64 = 504;
    const ERROR_EVENT_REDEEMED: u64 = 505;

    public struct Event has key, store {
        id: object::UID,

        merkle_root: vector<u8>,

        receiving_token: type_name::TypeName,
        sending_token: type_name::TypeName,

        is_active: bool,
        redemptions: vector<bool>,
    }

    public struct ReceivingBalanceTag has copy, drop, store {}
    public struct SendingBalanceTag has copy, drop, store {}
    public struct RedemptionParams has copy, drop {
        index: u16,
        timestamp: u64,
        receipient: address,
        receiving_amount: u64,
        sending_amount: u64,
    }

    // ASSERT
    public(package) fun assert_is_valid_proof(
        event: &Event,
        index: u16, 
        timestamp: u64,
        user: address, 
        receiving_amount: u64, 
        sending_amount: u64, 
        proofs: vector<vector<u8>>
    ) {
        let redemption_params = RedemptionParams {
            index: index,
            timestamp: timestamp,
            receipient: user,
            receiving_amount: receiving_amount,
            sending_amount: sending_amount,
        };
        let redemption_data = bcs::to_bytes(&redemption_params);

        let root: vector<u8> = event.merkle_root;
        let leaf: vector<u8> = hash::keccak256(&redemption_data);

        let is_valid_proof = shared::verify_proof(proofs, root, leaf);

        assert!(is_valid_proof, ERROR_EVENT_INVALID_PROOF);
    }

    public(package) fun assert_is_valid_redemption(
        event: &Event,
        index: u16,
    ) {
       let idx = (index as u64);
        assert!(idx < vector::length(&event.redemptions), ERROR_EVENT_INVALID_INDEX);
        assert!(!*vector::borrow(&event.redemptions, idx), ERROR_EVENT_REDEEMED);
    }

    // MAIN LOGIC READER
    public(package) fun is_redeemed(event: &Event, index: u16): bool {
        let idx = (index as u64);
        assert!(idx < vector::length(&event.redemptions), ERROR_EVENT_INVALID_INDEX);

        let slot = vector::borrow(&event.redemptions, idx);
        *slot
    }

    public(package) fun get_event_info(event: &Event): (
        vector<u8>, 
        type_name::TypeName, 
        type_name::TypeName,
        bool, 
        vector<bool>, 
    ) {
        (
            event.merkle_root,
            event.receiving_token,
            event.sending_token,
            event.is_active,
            event.redemptions,
        )
    }

    public(package) fun remaining_receiving_balance<R>(event: &Event): u64 {
        let stored: &balance::Balance<R> = dynamic_field::borrow<ReceivingBalanceTag, balance::Balance<R>>(
            &event.id,
            ReceivingBalanceTag {}
        );
        balance::value(stored)
    }

    public(package) fun remaining_sending_balance<S>(event: &Event): u64 {
        let stored: &balance::Balance<S> = dynamic_field::borrow<SendingBalanceTag, balance::Balance<S>>(
            &event.id,
            SendingBalanceTag {}
        );
        balance::value(stored)
    }

    // MAIN LOGIC WRITER
    public(package) fun new<R, S>(
        user_count: u16,
        merkle_root: vector<u8>,
        receiving_coin: coin::Coin<R>,
        sending_coin: coin::Coin<S>,
        ctx: &mut TxContext
    ): Event {
        assert!(vector::length(&merkle_root) == 32, ERROR_EVENT_INVALID_ROOT_LEN);

        let mut redemptions = vector::empty<bool>();
        let mut i = 0 as u16;
        while (i < user_count) {
            vector::push_back(&mut redemptions, false);
            i = i + 1;
        };

        let mut id = object::new(ctx);

        let receiving_token: type_name::TypeName = type_name::with_defining_ids<R>();
        let sending_token: type_name::TypeName = type_name::with_defining_ids<S>();

        let receiving_balance = coin::into_balance(receiving_coin);
        dynamic_field::add<ReceivingBalanceTag, balance::Balance<R>>(&mut id, ReceivingBalanceTag {}, receiving_balance);

        let sending_balance = coin::into_balance(sending_coin);
        dynamic_field::add<SendingBalanceTag, balance::Balance<S>>(&mut id, SendingBalanceTag {}, sending_balance);

        Event {
            id: id,
            merkle_root,
            receiving_token,
            sending_token,
            is_active: true,
            redemptions,
        }
    }

    public(package) fun set_redemption(event: &mut Event, index: u16) {
        let idx = (index as u64);
        assert!(idx < vector::length(&event.redemptions), ERROR_EVENT_INVALID_INDEX);

        let slot = vector::borrow_mut(&mut event.redemptions, idx);
        *slot = true;
    }

    public(package) fun update_status(event: &mut Event, status: bool) {
        event.is_active = status;
    }

    public(package) fun deposit_sending_coin<S>(event: &mut Event, coin_in: coin::Coin<S>) {
        assert!(type_name::with_defining_ids<S>() == event.sending_token, ERROR_EVENT_MISSMATCH_TYPE);

        let add_bal = coin::into_balance(coin_in);
        let stored: &mut balance::Balance<S> = dynamic_field::borrow_mut<SendingBalanceTag, balance::Balance<S>>(
            &mut event.id,
            SendingBalanceTag {}
        );

        balance::join(stored, add_bal);
    }

    public(package) fun withdraw_sending_coin<S>(event: &mut Event, amount: u64, ctx: &mut TxContext): coin::Coin<S> {
        assert!(type_name::with_defining_ids<S>() == event.sending_token, ERROR_EVENT_MISSMATCH_TYPE);

        let stored: &mut balance::Balance<S> = dynamic_field::borrow_mut<SendingBalanceTag, balance::Balance<S>>(
            &mut event.id,
            SendingBalanceTag {}
        );

        let taken_bal = balance::split(stored, amount);
        coin::from_balance(taken_bal, ctx)
    }

    public(package) fun withdraw_receiving_coin<R>(event: &mut Event, amount: u64, ctx: &mut TxContext): coin::Coin<R> {
        assert!(type_name::with_defining_ids<R>() == event.receiving_token, ERROR_EVENT_MISSMATCH_TYPE);

        let stored: &mut balance::Balance<R> = dynamic_field::borrow_mut<ReceivingBalanceTag, balance::Balance<R>>(
            &mut event.id,
            ReceivingBalanceTag {}
        );

        let taken_bal = balance::split(stored, amount);
        coin::from_balance(taken_bal, ctx)
    }
}