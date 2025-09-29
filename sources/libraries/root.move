module coin98_vault_sui::root {
    const ERROR_CALLER_NOT_ROOT: u64 = 1;
    
    const ROOTS: vector<address> = vector[
        @0x0e753adcf1dbf8107f599046ff6e1635220a4ec6f010f68a9535413efe5e4f74,
    ];

    public(package) fun assert_only_root(caller: address) {
        let roots = ROOTS;
        assert!(vector::contains(&roots, &caller), ERROR_CALLER_NOT_ROOT);
    }
}