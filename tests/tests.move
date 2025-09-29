// #[test_only]
// module coin98_vault_sui::tests {
//     use coin98_vault_sui::admin;
//     use coin98_vault_sui::constant;
//     use coin98_vault_sui::factory;
//     use coin98_vault_sui::ownable2step;
//     use coin98_vault_sui::schedule;
//     use coin98_vault_sui::vault;

//     use std::debug;
//     use std::string;
//     use std::type_name;
    
//     use sui::coin;
//     use sui::clock;
//     use sui::object;
//     use sui::sui::SUI;
//     use sui::test_scenario;
//     use sui::test_utils;
//     use sui::transfer;

//     // Test token types
//     public struct USDC has drop {}
//     public struct USDT has drop {}

//     const OWNER: address = @0x1;
//     const ADMIN: address = @0x2;
//     const USER: address = @0x3;

//     // Test constants
//     const EVENT_ID: u64 = 1;
//     const USER_COUNT: u16 = 100;
//     const TIMESTAMP: u64 = 1000000;
//     const RECEIVING_AMOUNT: u64 = 1000;
//     const SENDING_AMOUNT: u64 = 500;
//     const INDEX: u16 = 0;

//     #[test]
//     fun test_create_factory() {
//         let mut scenario = test_scenario::begin(OWNER);
//         let ctx = test_scenario::ctx(&mut scenario);

//         let factory_address = factory::create_factory(ctx, OWNER);

//         let mut factory = test_scenario::borrow_mut<factory::Factory>(&mut scenario, factory_address);

//         debug::print(&factory_address);

//         assert!(factory_address != @0x0, 0);

//         test_scenario::end(scenario);
//     }

//     // #[test]
//     // fun test_create_vault() {
//     //     let mut scenario = test_scenario::begin(OWNER);
//     //     let ctx = test_scenario::ctx(&mut scenario);

//     //     let factory_address = factory::create_factory(ctx, OWNER);

       
//     //     test_scenario::end(scenario);
//     // }

//     // #[test]
//     // fun test_transfer_ownership_success() {
//     //     let mut scenario = test_scenario::begin(OWNER);
//     //     let ctx = test_scenario::ctx(&mut scenario);

//     //     let mut vault = vault::create_vault(OWNER, ctx);
        
//     //     vault::transfer_ownership(&mut vault, USER, ctx);

//     //     assert!(vault::get_owner(&vault) == OWNER, 0);
//     //     assert!(vault::get_pending_owner(&vault) == USER, 1);
        
//     //     transfer::public_transfer(vault, OWNER);
//     //     test_scenario::end(scenario);
//     // }

//     // #[test]
//     // #[expected_failure(abort_code = coin98_vault_sui::ownable2step::ERROR_OWNABLE_INVALID_OWNER)]
//     // fun test_transfer_ownership_fail_unauthorized() {
//     //     let mut scenario = test_scenario::begin(USER);
//     //     let ctx = test_scenario::ctx(&mut scenario);

//     //     let mut vault = vault::create_vault(OWNER, ctx);
        
//     //     vault::transfer_ownership(&mut vault, USER, ctx);

//     //     assert!(vault::get_owner(&vault) == OWNER, 0);
//     //     assert!(vault::get_pending_owner(&vault) == USER, 1);
        
//     //     transfer::public_transfer(vault, USER);
//     //     test_scenario::end(scenario);
//     // }

//     // #[test]
//     // fun test_accept_ownership_success() {
//     //     let mut scenario = test_scenario::begin(OWNER);
//     //     let ctx = test_scenario::ctx(&mut scenario);

//     //     let mut vault = vault::create_vault(OWNER, ctx);
        
//     //     vault::transfer_ownership(&mut vault, USER, ctx);

//     //     assert!(vault::get_owner(&vault) == OWNER, 0);
//     //     assert!(vault::get_pending_owner(&vault) == USER, 1);
        
//     //     test_scenario::end(scenario);
        
//     //     let mut scenario = test_scenario::begin(USER);
//     //     let ctx = test_scenario::ctx(&mut scenario);
        
//     //     vault::accept_ownership(&mut vault, ctx);

//     //     assert!(vault::get_owner(&vault) == USER, 0);
//     //     assert!(vault::get_pending_owner(&vault) == constant::zero_address(), 1);
        
//     //     transfer::public_transfer(vault, USER);
//     //     test_scenario::end(scenario);
//     // }

//     // #[test]
//     // #[expected_failure(abort_code = coin98_vault_sui::ownable2step::ERROR_OWNABLE_INVALID_PENDING_OWNER)]
//     // fun test_accept_ownership_fail_unauthorized() {
//     //     let mut scenario = test_scenario::begin(OWNER);
//     //     let ctx = test_scenario::ctx(&mut scenario);
        
//     //     let mut vault = vault::create_vault(OWNER, ctx);
        
//     //     vault::transfer_ownership(&mut vault, USER, ctx);

//     //     assert!(vault::get_owner(&vault) == OWNER, 0);
//     //     assert!(vault::get_pending_owner(&vault) == USER, 1);
        
//     //     test_scenario::end(scenario);
        
//     //     let mut scenario = test_scenario::begin(ADMIN);
//     //     let ctx = test_scenario::ctx(&mut scenario);
        
//     //     vault::accept_ownership(&mut vault, ctx);

//     //     transfer::public_transfer(vault, OWNER);
//     //     test_scenario::end(scenario);
//     // }

//     // #[test]
//     // fun test_renounce_ownership_success() {
//     //     let mut scenario = test_scenario::begin(OWNER);
//     //     let ctx = test_scenario::ctx(&mut scenario);
        
//     //     let mut vault = vault::create_vault(OWNER, ctx);
        
//     //     vault::renounce_ownership(&mut vault, ctx);

//     //     assert!(vault::get_owner(&vault) == constant::zero_address(), 0);
//     //     assert!(vault::get_pending_owner(&vault) == constant::zero_address(), 1);
        
//     //     transfer::public_transfer(vault, OWNER);
//     //     test_scenario::end(scenario);
//     // }

//     // #[test]
//     // #[expected_failure(abort_code = coin98_vault_sui::ownable2step::ERROR_OWNABLE_INVALID_OWNER)]
//     // fun test_renounce_ownership_fail_unauthorized() {
//     //     let mut scenario = test_scenario::begin(USER);
//     //     let ctx = test_scenario::ctx(&mut scenario);
        
//     //     let mut vault = vault::create_vault(OWNER, ctx);
        
//     //     vault::renounce_ownership(&mut vault, ctx);

//     //     transfer::public_transfer(vault, OWNER);
//     //     test_scenario::end(scenario);
//     // }
    
//     // #[test]
//     // fun test_set_vault_success() {
//     //     let mut scenario = test_scenario::begin(OWNER);
//     //     let ctx = test_scenario::ctx(&mut scenario);

//     //     let mut vault = vault::create_vault(OWNER, ctx);

//     //     assert!(!vault::is_admin(&vault, ADMIN), 0);
//     //     assert!(!vault::is_admin(&vault, USER), 0);
//     //     assert!(vault::is_admin(&vault, OWNER), 0);
        
//     //     let new_admins = vector[ADMIN, USER];
//     //     vault::set_vault(&mut vault, new_admins, ctx);
        
//     //     assert!(vault::is_admin(&vault, ADMIN), 1);
//     //     assert!(vault::is_admin(&vault, USER), 1);

//     //     transfer::public_transfer(vault, OWNER);
//     //     test_scenario::end(scenario);
//     // }

//     // #[test]
//     // #[expected_failure(abort_code = coin98_vault_sui::ownable2step::ERROR_OWNABLE_INVALID_OWNER)]
//     // fun test_set_vault_fail_unauthorized() {
//     //     let mut scenario = test_scenario::begin(OWNER);
//     //     let ctx = test_scenario::ctx(&mut scenario);

//     //     let mut vault = vault::create_vault(OWNER, ctx);

//     //     let new_admins = vector[ADMIN, USER];
//     //     vault::set_vault(&mut vault, new_admins, ctx);
        
//     //     test_scenario::end(scenario);
        
//     //     let mut scenario = test_scenario::begin(USER);
//     //     let ctx = test_scenario::ctx(&mut scenario);
        
//     //     let new_admins = vector[USER];
//     //     vault::set_vault(&mut vault, new_admins, ctx);

//     //     transfer::public_transfer(vault, OWNER);
//     //     test_scenario::end(scenario);
//     // }

//     // #[test]
//     // fun test_create_schedule_distribute_success() {
//     //     let mut scenario = test_scenario::begin(OWNER);
//     //     let ctx = test_scenario::ctx(&mut scenario);

//     //     let mut vault = vault::create_vault(OWNER, ctx);
        
//     //     let receiving_coin = coin::mint_for_testing<SUI>(10000, ctx);
//     //     let sending_coin = coin::mint_for_testing<USDC>(5000, ctx);
        
//     //     let merkle_root = vector[
//     //         1u8, 2u8, 3u8, 4u8, 5u8, 6u8, 7u8, 8u8,
//     //         9u8, 10u8, 11u8, 12u8, 13u8, 14u8, 15u8, 16u8,
//     //         17u8, 18u8, 19u8, 20u8, 21u8, 22u8, 23u8, 24u8,
//     //         25u8, 26u8, 27u8, 28u8, 29u8, 30u8, 31u8, 32u8
//     //     ];

//     //     let event_id = vault::create_schedule<SUI, USDC>(
//     //         &mut vault,
//     //         USER_COUNT,
//     //         EVENT_ID,
//     //         TIMESTAMP,
//     //         merkle_root,
//     //         false,
//     //         type_name::with_defining_ids<SUI>(),
//     //         receiving_coin,
//     //         type_name::with_defining_ids<USDC>(),
//     //         sending_coin,
//     //         ctx
//     //     );

//     //     let (schedule_event_id, schedule_timestamp, schedule_merkle_root, schedule_is_active, schedule_redemptions) = vault::get_schedule(&mut vault, EVENT_ID);
//     //     assert!(vault::is_distribution(&mut vault, EVENT_ID), 0);
//     //     assert!(schedule_event_id == EVENT_ID, 0);
//     //     assert!(schedule_timestamp == TIMESTAMP, 0);
//     //     assert!(schedule_merkle_root == merkle_root, 0);
//     //     assert!(schedule_is_active == true, 0);
//     //     assert!(vector::length(&schedule_redemptions) == USER_COUNT as u64, 0);

//     //     transfer::public_transfer(vault, OWNER);
//     //     test_scenario::end(scenario);
//     // }

//     // #[test]
//     // #[expected_failure(abort_code = coin98_vault_sui::vault::ERROR_MUST_BE_OWNER_OR_ADMIN)]
//     // fun test_create_schedule_distribute_fail_unauthorized() {
//     //     let mut scenario = test_scenario::begin(USER);
//     //     let ctx = test_scenario::ctx(&mut scenario);

//     //     let mut vault = vault::create_vault(OWNER, ctx);
        
//     //     let receiving_coin = coin::mint_for_testing<SUI>(10000, ctx);
//     //     let sending_coin = coin::mint_for_testing<USDC>(5000, ctx);
        
//     //     let merkle_root = vector[
//     //         1u8, 2u8, 3u8, 4u8, 5u8, 6u8, 7u8, 8u8,
//     //         9u8, 10u8, 11u8, 12u8, 13u8, 14u8, 15u8, 16u8,
//     //         17u8, 18u8, 19u8, 20u8, 21u8, 22u8, 23u8, 24u8,
//     //         25u8, 26u8, 27u8, 28u8, 29u8, 30u8, 31u8, 32u8
//     //     ];

//     //     vault::create_schedule<SUI, USDC>(
//     //         &mut vault,
//     //         USER_COUNT,
//     //         EVENT_ID,
//     //         TIMESTAMP,
//     //         merkle_root,
//     //         false,
//     //         type_name::with_defining_ids<SUI>(),
//     //         receiving_coin,
//     //         type_name::with_defining_ids<USDC>(),
//     //         sending_coin,
//     //         ctx
//     //     );

//     //     transfer::public_transfer(vault, OWNER);
//     //     test_scenario::end(scenario);
//     // }

//     // #[test]
//     // #[expected_failure(abort_code = coin98_vault_sui::schedule::ERROR_SCHEDULE_MISSMATCH_TYPE)]
//     // fun test_create_schedule_distribute_fail_missmatch_type() {
//     //     let mut scenario = test_scenario::begin(OWNER);
//     //     let ctx = test_scenario::ctx(&mut scenario);

//     //     let mut vault = vault::create_vault(OWNER, ctx);
        
//     //     let receiving_coin = coin::mint_for_testing<SUI>(10000, ctx);
//     //     let sending_coin = coin::mint_for_testing<USDC>(5000, ctx);
        
//     //     let merkle_root = vector[
//     //         1u8, 2u8, 3u8, 4u8, 5u8, 6u8, 7u8, 8u8,
//     //         9u8, 10u8, 11u8, 12u8, 13u8, 14u8, 15u8, 16u8,
//     //         17u8, 18u8, 19u8, 20u8, 21u8, 22u8, 23u8, 24u8,
//     //         25u8, 26u8, 27u8, 28u8, 29u8, 30u8, 31u8, 32u8
//     //     ];

//     //     vault::create_schedule<SUI, USDC>(
//     //         &mut vault,
//     //         USER_COUNT,
//     //         EVENT_ID,
//     //         TIMESTAMP,
//     //         merkle_root,
//     //         false,
//     //         type_name::with_defining_ids<SUI>(),
//     //         receiving_coin,
//     //         type_name::with_defining_ids<USDT>(),
//     //         sending_coin,
//     //         ctx
//     //     );

//     //     transfer::public_transfer(vault, OWNER);
//     //     test_scenario::end(scenario);
//     // }

//     // #[test]
//     // fun test_set_schedule_status_success() {
//     //     let mut scenario = test_scenario::begin(OWNER);
//     //     let ctx = test_scenario::ctx(&mut scenario);

//     //     let mut vault = vault::create_vault(OWNER, ctx);
        
//     //     let receiving_coin = coin::mint_for_testing<SUI>(10000, ctx);
//     //     let sending_coin = coin::mint_for_testing<USDC>(5000, ctx);
//     //     let merkle_root = vector[
//     //         1u8, 2u8, 3u8, 4u8, 5u8, 6u8, 7u8, 8u8,
//     //         9u8, 10u8, 11u8, 12u8, 13u8, 14u8, 15u8, 16u8,
//     //         17u8, 18u8, 19u8, 20u8, 21u8, 22u8, 23u8, 24u8,
//     //         25u8, 26u8, 27u8, 28u8, 29u8, 30u8, 31u8, 32u8
//     //     ];

//     //     vault::create_schedule<SUI, USDC>(
//     //         &mut vault,
//     //         USER_COUNT,
//     //         EVENT_ID,
//     //         TIMESTAMP,
//     //         merkle_root,
//     //         false,
//     //         type_name::with_defining_ids<SUI>(),
//     //         receiving_coin,
//     //         type_name::with_defining_ids<USDC>(),
//     //         sending_coin,
//     //         ctx
//     //     );

//     //     let (schedule_event_id, schedule_timestamp, schedule_merkle_root, schedule_is_active, schedule_redemptions) = vault::get_schedule(&mut vault, EVENT_ID);
//     //     assert!(schedule_is_active == true, 0);

//     //     vault::set_schedule_status(&mut vault, EVENT_ID, false, ctx);

//     //     let (schedule_event_id, schedule_timestamp, schedule_merkle_root, schedule_is_active, schedule_redemptions) = vault::get_schedule(&mut vault, EVENT_ID);
//     //     assert!(schedule_is_active == false, 0);
        
//     //     transfer::public_transfer(vault, OWNER);
//     //     test_scenario::end(scenario);
//     // }

//     // #[test]
//     // #[expected_failure(abort_code = coin98_vault_sui::vault::ERROR_MUST_BE_OWNER_OR_ADMIN)]
//     // fun test_set_schedule_status_fail_unauthorized() {
//     //     let mut scenario = test_scenario::begin(USER);
//     //     let ctx = test_scenario::ctx(&mut scenario);

//     //     let mut vault = vault::create_vault(OWNER, ctx);
        
//     //     let receiving_coin = coin::mint_for_testing<SUI>(10000, ctx);
//     //     let sending_coin = coin::mint_for_testing<USDC>(5000, ctx);
//     //     let merkle_root = vector[
//     //         1u8, 2u8, 3u8, 4u8, 5u8, 6u8, 7u8, 8u8,
//     //         9u8, 10u8, 11u8, 12u8, 13u8, 14u8, 15u8, 16u8,
//     //         17u8, 18u8, 19u8, 20u8, 21u8, 22u8, 23u8, 24u8,
//     //         25u8, 26u8, 27u8, 28u8, 29u8, 30u8, 31u8, 32u8
//     //     ];

//     //     vault::create_schedule<SUI, USDC>(
//     //         &mut vault,
//     //         USER_COUNT,
//     //         EVENT_ID,
//     //         TIMESTAMP,
//     //         merkle_root,
//     //         false,
//     //         type_name::with_defining_ids<SUI>(),
//     //         receiving_coin,
//     //         type_name::with_defining_ids<USDC>(),
//     //         sending_coin,
//     //         ctx
//     //     );

//     //     let (schedule_event_id, schedule_timestamp, schedule_merkle_root, schedule_is_active, schedule_redemptions) = vault::get_schedule(&mut vault, EVENT_ID);
//     //     assert!(schedule_is_active == true, 0);

//     //     vault::set_schedule_status(&mut vault, EVENT_ID, false, ctx);

//     //     let (schedule_event_id, schedule_timestamp, schedule_merkle_root, schedule_is_active, schedule_redemptions) = vault::get_schedule(&mut vault, EVENT_ID);
//     //     assert!(schedule_is_active == true, 0);
        
//     //     transfer::public_transfer(vault, OWNER);
//     //     test_scenario::end(scenario);
//     // }

//     // #[test]
//     // fun test_withdraw_token() {
//     //     let mut scenario = test_scenario::begin(OWNER);
//     //     let ctx = test_scenario::ctx(&mut scenario);

//     //     let vault = vault::create_vault(OWNER, ctx);

//     //     // let coin_for_vault = coin::mint_for_testing_with_owner<SUI>(1000, object::id(&vault), ctx);

//     //     let coin_for_vault = coin::mint_for_testing<SUI>(1000, ctx);
//     //     let vault_addr: address = object::id(&vault); // ép kiểu rõ ràng để tránh lỗi
//     //     // let vault_address = vault::get_vault(&mut vault);
//     //     transfer::public_transfer(coin_for_vault, vault_addr);
//     //     // transfer::share_object(vault);
        
//     //     // let test_coin_vault = coin::mint_for_testing<SUI>(1000, ctx);
//     //     // transfer::public_transfer(test_coin_vault, object::id(&vault));

//     //     // let test_coin = coin::mint_for_testing<SUI>(500, ctx);
//     //     // vault::withdraw_token(&vault, test_coin, USER, ctx);

//     //     // transfer::public_transfer(vault, OWNER);
//     //     test_scenario::end(scenario);
//     // }

//     // #[test]
//     // #[expected_failure(abort_code = coin98_vault_sui::vault::ERROR_MUST_BE_OWNER_OR_ADMIN)]
//     // fun test_withdraw_token_unauthorized() {
//     //     let mut scenario = test_scenario::begin(OWNER);
//     //     let ctx = test_scenario::ctx(&mut scenario);

//     //     // Create vault
//     //     let vault = vault::create_vault(OWNER, ctx);
        
//     //     test_scenario::end(scenario);
        
//     //     // Switch to unauthorized user
//     //     let mut scenario = test_scenario::begin(USER);
//     //     let ctx = test_scenario::ctx(&mut scenario);
        
//     //     let test_coin = coin::mint_for_testing<SUI>(1000, ctx);
        
//     //     // This should fail - USER is not owner or admin
//     //     vault::withdraw_token(&vault, test_coin, USER, ctx);

//     //     transfer::public_transfer(vault, OWNER);
//     //     test_scenario::end(scenario);
//     // }

//     // #[test]
//     // fun test_redeem_token_basic() {
//     //     let mut scenario = test_scenario::begin(OWNER);
//     //     let ctx = test_scenario::ctx(&mut scenario);

//     //     // Create vault and schedule
//     //     let mut vault = vault::create_vault(OWNER, ctx);
        
//     //     let receiving_coin = coin::mint_for_testing<SUI>(10000, ctx);
//     //     let sending_coin = coin::mint_for_testing<USDC>(5000, ctx);
//     //     let merkle_root = vector[
//     //         1u8, 2u8, 3u8, 4u8, 5u8, 6u8, 7u8, 8u8,
//     //         9u8, 10u8, 11u8, 12u8, 13u8, 14u8, 15u8, 16u8,
//     //         17u8, 18u8, 19u8, 20u8, 21u8, 22u8, 23u8, 24u8,
//     //         25u8, 26u8, 27u8, 28u8, 29u8, 30u8, 31u8, 32u8
//     //     ];

//     //     vault::create_schedule<SUI, USDC>(
//     //         &mut vault,
//     //         USER_COUNT,
//     //         EVENT_ID,
//     //         TIMESTAMP,
//     //         merkle_root,
//     //         false,
//     //         type_name::with_defining_ids<SUI>(),
//     //         receiving_coin,
//     //         type_name::with_defining_ids<USDC>(),
//     //         sending_coin,
//     //         ctx
//     //     );

//     //     // Create clock for timestamp validation
//     //     let mut clock = clock::create_for_testing(ctx);
//     //     clock::set_for_testing(&mut clock, TIMESTAMP + 1000); // Set time after schedule timestamp

//     //     test_scenario::end(scenario);
        
//     //     // Switch to USER context for redemption
//     //     let mut scenario = test_scenario::begin(USER);
//     //     let ctx = test_scenario::ctx(&mut scenario);
        
//     //     // Create user's sending coin
//     //     let user_sending_coin = coin::mint_for_testing<USDC>(SENDING_AMOUNT, ctx);
        
//     //     // Create mock proof (this would normally be a valid merkle proof)
//     //     let _proofs = vector[
//     //         vector[1u8, 2u8, 3u8, 4u8],
//     //         vector[5u8, 6u8, 7u8, 8u8]
//     //     ];

//     //     // Note: This test will fail at proof verification since we're using mock data
//     //     // In a real scenario, you'd need valid merkle proofs
//     //     // vault::redeem_token<SUI, USDC>(
//     //     //     &mut vault,
//     //     //     EVENT_ID,
//     //     //     INDEX,
//     //     //     TIMESTAMP,
//     //     //     proofs,
//     //     //     RECEIVING_AMOUNT,
//     //     //     SENDING_AMOUNT,
//     //     //     user_sending_coin,
//     //     //     &clock,
//     //     //     ctx
//     //     // );

//     //     // Clean up
//     //     coin::burn_for_testing(user_sending_coin);
//     //     clock::destroy_for_testing(clock);
//     //     transfer::public_transfer(vault, OWNER);
//     //     test_scenario::end(scenario);
//     // }

//     // #[test]
//     // #[expected_failure(abort_code = coin98_vault_sui::vault::ERROR_SCHEDULE_LOCKED)]
//     // fun test_redeem_token_before_timestamp() {
//     //     let mut scenario = test_scenario::begin(OWNER);
//     //     let ctx = test_scenario::ctx(&mut scenario);

//     //     // Create vault and schedule
//     //     let mut vault = vault::create_vault(OWNER, ctx);
        
//     //     let receiving_coin = coin::mint_for_testing<SUI>(10000, ctx);
//     //     let sending_coin = coin::mint_for_testing<USDC>(5000, ctx);
//     //     let merkle_root = vector[
//     //         1u8, 2u8, 3u8, 4u8, 5u8, 6u8, 7u8, 8u8,
//     //         9u8, 10u8, 11u8, 12u8, 13u8, 14u8, 15u8, 16u8,
//     //         17u8, 18u8, 19u8, 20u8, 21u8, 22u8, 23u8, 24u8,
//     //         25u8, 26u8, 27u8, 28u8, 29u8, 30u8, 31u8, 32u8
//     //     ];

//     //     vault::create_schedule<SUI, USDC>(
//     //         &mut vault,
//     //         USER_COUNT,
//     //         EVENT_ID,
//     //         TIMESTAMP,
//     //         merkle_root,
//     //         false,
//     //         type_name::with_defining_ids<SUI>(),
//     //         receiving_coin,
//     //         type_name::with_defining_ids<USDC>(),
//     //         sending_coin,
//     //         ctx
//     //     );

//     //     // Create clock with time BEFORE schedule timestamp
//     //     let mut clock = clock::create_for_testing(ctx);
//     //     clock::set_for_testing(&mut clock, TIMESTAMP - 1000);

//     //     test_scenario::end(scenario);
        
//     //     // Switch to USER context
//     //     let mut scenario = test_scenario::begin(USER);
//     //     let ctx = test_scenario::ctx(&mut scenario);
        
//     //     let user_sending_coin = coin::mint_for_testing<USDC>(SENDING_AMOUNT, ctx);
//     //     let proofs = vector[vector[1u8, 2u8, 3u8, 4u8]];

//     //     // This should fail due to timestamp check
//     //     vault::redeem_token<SUI, USDC>(
//     //         &mut vault,
//     //         EVENT_ID,
//     //         INDEX,
//     //         TIMESTAMP,
//     //         proofs,
//     //         RECEIVING_AMOUNT,
//     //         SENDING_AMOUNT,
//     //         user_sending_coin,
//     //         &clock,
//     //         ctx
//     //     );

//     //     clock::destroy_for_testing(clock);
//     //     transfer::public_transfer(vault, OWNER);
//     //     test_scenario::end(scenario);
//     // }
// }
