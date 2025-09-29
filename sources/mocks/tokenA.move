module mocks::token_a {
    use sui::coin;

    public struct TOKEN_A has drop {}

    fun init(witness: TOKEN_A, ctx: &mut TxContext) {
        let (treasury, metadata) = coin::create_currency<TOKEN_A>(
            witness,
            6,                      // decimals
            b"TOKEN_A",             // symbol
            b"Token A",             // name
            b"",                    // description
            option::none(),         // icon url
            ctx
        );
        transfer::public_transfer(treasury, tx_context::sender(ctx));
        transfer::public_freeze_object(metadata);
    }

    public fun mint(
        treasury: &mut coin::TreasuryCap<TOKEN_A>,
        amount: u64,
        recipient: address,
        ctx: &mut TxContext
    ) {
        let c = coin::mint(treasury, amount, ctx);
        transfer::public_transfer(c, recipient);
    }
}
