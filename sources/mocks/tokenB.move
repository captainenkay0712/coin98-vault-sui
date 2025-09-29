module mocks::token_b {
    use sui::coin;

    public struct TOKEN_B has drop {}

    fun init(witness: TOKEN_B, ctx: &mut TxContext) {
        let (treasury, metadata) = coin::create_currency<TOKEN_B>(
            witness,
            8,
            b"TOKEN_B",
            b"Token B",
            b"",
            option::none(),
            ctx
        );
        transfer::public_transfer(treasury, tx_context::sender(ctx));
        transfer::public_freeze_object(metadata);
    }

    public fun mint(
        treasury: &mut coin::TreasuryCap<TOKEN_B>,
        amount: u64,
        recipient: address,
        ctx: &mut TxContext
    ) {
        let c = coin::mint(treasury, amount, ctx);
        transfer::public_transfer(c, recipient);
    }
}
