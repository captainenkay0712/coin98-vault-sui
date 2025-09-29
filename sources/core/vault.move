module coin98_vault_sui::vault{
    use coin98_vault_sui::admin;
    use coin98_vault_sui::constant;
    use coin98_vault_sui::fees;
    use coin98_vault_sui::ownable2step;
    use coin98_vault_sui::schedule;

    use sui::balance;
    use sui::coin;
    use sui::clock;
    use sui::dynamic_field;
    use sui::event;
    use std::type_name;
    use sui::sui::SUI;

    const ERROR_INVALID_FEES: u64 = 301;

    const ERROR_MUST_BE_OWNER_OR_ADMIN: u64 = 401;
    const ERROR_SCHEDULE_LOCKED: u64 = 402;
    const ERROR_INVALID_SCHEDULE: u64 = 403;
    const ERROR_INSUFFICIENT_TOKEN: u64 = 404;

    public struct Vault has key, store {
        id: object::UID,
        ownable: ownable2step::Ownable,
        admins: admin::Admins,
        fees: address,
        reward_pool: balance::Balance<SUI>,
    }

    public struct EventIdToEvent has copy, drop, store { 
        event_id: u64 
    }

    // EVENT
    public struct Redeemed has copy, drop {
        event_id: u64,
        index: u16,
        timestamp: u64,
        receipient: address,
        receiving_token: type_name::TypeName,
        receiving_amount: u64,
        sending_token: type_name::TypeName,
        sending_amount: u64,
    }

    public struct Withdrawn has copy, drop {
        destination: address,
        amount: u64,
    }

    // ASSERT
    fun assert_only_owner_or_admin(vault: &Vault, sender: address) {
        assert!(ownable2step::owner_of(&vault.ownable) == sender || admin::is_admin(&vault.admins, sender), ERROR_MUST_BE_OWNER_OR_ADMIN);
    }

    fun assert_valid_fees(vault: &Vault, fees: &fees::Fees) {
        assert!(vault.fees == fees::address_of(fees), ERROR_INVALID_FEES);
    }

    // MAIN LOGIC READER
    public fun is_redeemed(vault: &Vault, event_id: u64, index: u16): bool {
        let event: &schedule::Event = dynamic_field::borrow<EventIdToEvent, schedule::Event>(
            &vault.id,
            EventIdToEvent { event_id }
        );

        schedule::is_redeemed(event, index)
    }

    public fun event_info(vault: &Vault, event_id: u64): (
        vector<u8>, 
        type_name::TypeName, 
        type_name::TypeName, 
        bool, 
        vector<bool>
    ) {
        let event: &schedule::Event = dynamic_field::borrow<EventIdToEvent, schedule::Event>(
            &vault.id,
            EventIdToEvent { event_id }
        );

        schedule::get_event_info(event)
    }

    public fun remaining_reward_balance(vault: &Vault): u64 {
        balance::value(&vault.reward_pool)
    }

    public fun event_remaining_receiving_balance<R>(vault: &Vault, event_id: u64): u64 {
        let event: &schedule::Event = dynamic_field::borrow<EventIdToEvent, schedule::Event>(
            &vault.id,
            EventIdToEvent { event_id }
        );
        schedule::remaining_receiving_balance<R>(event)
    }

    public fun event_remaining_sending_balance<S>(vault: &Vault, event_id: u64): u64 {
        let event: &schedule::Event = dynamic_field::borrow<EventIdToEvent, schedule::Event>(
            &vault.id,
            EventIdToEvent { event_id }
        );
        schedule::remaining_sending_balance<S>(event)
    }

    // MAIN LOGIC WRITER
    public(package) fun new(owner: address, fees: address, ctx: &mut TxContext): address {
        let object_id = object::new(ctx);
        let addr = object::uid_to_address(&object_id);

        let vault = Vault {
            id: object_id,
            ownable: ownable2step::new(owner, ctx),
            admins: admin::new(owner, ctx),
            fees: fees,
            reward_pool: balance::zero<SUI>(),
        };

        transfer::share_object(vault);

        addr
    }

    public fun create_event<R, S>(
        vault: &mut Vault,
        event_id: u64,
        user_count: u16,
        merkle_root: vector<u8>,
        receiving_coin: coin::Coin<R>,
        sending_coin: coin::Coin<S>,
        ctx: &mut TxContext,
    ): u64 {
        assert_only_owner_or_admin(vault, tx_context::sender(ctx));

        let event: schedule::Event = schedule::new<R, S>(
            user_count,
            merkle_root,
            receiving_coin,
            sending_coin,
            ctx,
        );

        dynamic_field::add(&mut vault.id, EventIdToEvent { event_id }, event);

        event_id
    }

    public fun set_event_status(vault: &mut Vault, event_id: u64, status: bool, ctx: &mut TxContext) {
        assert_only_owner_or_admin(vault, tx_context::sender(ctx));

        let event: &mut schedule::Event = dynamic_field::borrow_mut<EventIdToEvent, schedule::Event>(
            &mut vault.id, 
            EventIdToEvent { event_id }
        );

        schedule::update_status(event, status);
    }

    #[allow(lint(self_transfer))]
    public fun redeem<R, S>(
        vault: &mut Vault,
        fees: &mut fees::Fees,
        clock: &clock::Clock,
        event_id: u64,
        index: u16,
        timestamp: u64,
        receipient: address,
        receiving_amount: u64,
        sending_amount: u64,
        proofs: vector<vector<u8>>,
        mut user_sending_coin: coin::Coin<S>,
        mut user_fee_coin: coin::Coin<SUI>,
        ctx: &mut TxContext,
    ) {
        assert_valid_fees(vault, fees);

        let sender = tx_context::sender(ctx);
        let event: &mut schedule::Event = dynamic_field::borrow_mut<EventIdToEvent, schedule::Event>(
            &mut vault.id,
            EventIdToEvent { event_id }
        );

        let (_, receiving_token, sending_token, is_active, _) = schedule::get_event_info(event);

        assert!(is_active, ERROR_SCHEDULE_LOCKED);
        assert!(timestamp <= clock::timestamp_ms(clock), ERROR_SCHEDULE_LOCKED);
        assert!(receipient != constant::zero_address(), ERROR_INVALID_SCHEDULE);

        schedule::assert_is_valid_proof(event, index, timestamp, receipient, receiving_amount, sending_amount, proofs);
        schedule::assert_is_valid_redemption(event, index);

        {
            let receiving_balance: u64 = schedule::remaining_receiving_balance<R>(event);

            assert!(receiving_amount <= receiving_balance, ERROR_INSUFFICIENT_TOKEN);
        };

        schedule::set_redemption(event, index);

        let fee = fees::fee(fees);
        if (fee > 0) {
            let reward = fees::owner_reward(fees);

            if (reward > 0) {
                let reward_part = coin::split(&mut user_fee_coin, reward, ctx);
                balance::join(&mut vault.reward_pool, coin::into_balance(reward_part));
            };

            let final_fee = fee - reward;
            if (final_fee > 0) {
                let fee_part = coin::split(&mut user_fee_coin, final_fee, ctx);
                fees::deposit_fee(fees, fee_part);
            };
        };
        transfer::public_transfer(user_fee_coin, sender);

        if (sending_amount > 0) {
            let vault_deposited = coin::split(&mut user_sending_coin, sending_amount, ctx);
            schedule::deposit_sending_coin<S>(event, vault_deposited);
        };
        transfer::public_transfer(user_sending_coin, sender);

        if (receiving_amount > 0) {
            let receive_coin: coin::Coin<R> = schedule::withdraw_receiving_coin<R>(event, receiving_amount, ctx);
            transfer::public_transfer(receive_coin, receipient);
        };

        event::emit(Redeemed {
            event_id,
            index,
            timestamp,
            receipient,
            receiving_token,
            receiving_amount,
            sending_token,
            sending_amount,
        });
    }

    public fun withdraw_reward(vault: &mut Vault, destination: address, amount: u64, ctx: &mut TxContext) {
        assert_only_owner_or_admin(vault, tx_context::sender(ctx));

        let balance = balance::value(&vault.reward_pool);
        assert!(balance >= amount, ERROR_INSUFFICIENT_TOKEN);

        let taken_bal = balance::split(&mut vault.reward_pool, amount);
        let reward_coin: coin::Coin<SUI> = coin::from_balance(taken_bal, ctx);
        transfer::public_transfer(reward_coin, destination);

        event::emit(Withdrawn {
            destination,
            amount,
        });
    }

    public fun withdraw_receiving_coin_from_event<R>(vault: &mut Vault, event_id: u64, destination: address, amount: u64, ctx: &mut TxContext) {
        assert_only_owner_or_admin(vault, tx_context::sender(ctx));

        let event: &mut schedule::Event = dynamic_field::borrow_mut<EventIdToEvent, schedule::Event>(
            &mut vault.id,
            EventIdToEvent { event_id }
        );

        let withdraw_coin: coin::Coin<R> = schedule::withdraw_receiving_coin<R>(event, amount, ctx);
        transfer::public_transfer(withdraw_coin, destination);

        event::emit(Withdrawn {
            destination,
            amount,
        });
    }

    public fun withdraw_sending_coin_from_event<S>(vault: &mut Vault, event_id: u64, destination: address, amount: u64, ctx: &mut TxContext) {
        assert_only_owner_or_admin(vault, tx_context::sender(ctx));

        let event: &mut schedule::Event = dynamic_field::borrow_mut<EventIdToEvent, schedule::Event>(
            &mut vault.id,
            EventIdToEvent { event_id }
        );

        let withdraw_coin: coin::Coin<S> = schedule::withdraw_sending_coin<S>(event, amount, ctx);
        transfer::public_transfer(withdraw_coin, destination);

        event::emit(Withdrawn {
            destination,
            amount,
        });
    }

    // OWNABLE
    public fun transfer_ownership(vault: &mut Vault, new_owner: address, ctx: &mut TxContext) {
        ownable2step::transfer_ownership(&mut vault.ownable, new_owner, ctx);
    }

    public fun accept_ownership(vault: &mut Vault, ctx: &mut TxContext) {
        ownable2step::accept_ownership(&mut vault.ownable, ctx);
    }

    public fun owner(vault: &Vault): address {
        ownable2step::owner_of(&vault.ownable)
    }

    public fun pending_owner(vault: &Vault): address {
        ownable2step::pending_owner_of(&vault.ownable)
    }

    // ADMIN
    public fun set_admins(vault: &mut Vault, new_admins: vector<address>, ctx: &mut TxContext) {
        ownable2step::assert_only_owner(&vault.ownable, tx_context::sender(ctx));
        admin::set_admins(&mut vault.admins, new_admins);
    }

    public fun admins(vault: &Vault): vector<address> {
        admin::admins(&vault.admins)
    }
}
