module coin98_vault_sui::constant {
    const ZERO_ADDRESS: address = @0x0;
    const ROOT_ADDRESSES: vector<address> = vector[
        @0x1, 
        @0x2
    ];

    const ERROR_ONLY_ROOT: u64 = 0;

    public(package) fun zero_address(): address {
        ZERO_ADDRESS
    }

    #[allow(implicit_const_copy)]
    public(package) fun assert_only_root(sender: address) {
        assert!(ROOT_ADDRESSES.contains(&sender), ERROR_ONLY_ROOT);
    }
}