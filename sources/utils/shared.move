module coin98_vault_sui::shared {
    use sui::hash;
    
    const ERROR_SHARED_INVALID_ROOT_LEN: u64 = 301;

    public(package) fun verify_proof(
        proofs: vector<vector<u8>>, 
        root: vector<u8>, 
        leaf: vector<u8>
    ): bool {
        assert!(vector::length(&root) == 32, ERROR_SHARED_INVALID_ROOT_LEN);
        assert!(vector::length(&leaf) == 32, ERROR_SHARED_INVALID_ROOT_LEN);

        let mut computed_hash = leaf;

        let proof_len: u64 = vector::length(&proofs);
        let mut i: u64 = 0;

        while (i < proof_len) {
            let proof_ref: &vector<u8> = vector::borrow(&proofs, i);
            let proof: vector<u8> = *proof_ref;

            assert!(vector::length(&proof) == 32, ERROR_SHARED_INVALID_ROOT_LEN);

            let concat = if (bytes_less(&computed_hash, &proof)) {
                concat_bytes(&computed_hash, &proof)
            } else {
                concat_bytes(&proof, &computed_hash)
            };

            computed_hash = hash::keccak256(&concat);
            i = i + 1;
        };

        computed_hash == root
    }

    fun concat_bytes(a: &vector<u8>, b: &vector<u8>): vector<u8> {
        let mut out = vector::empty<u8>();
        let la = vector::length(a);
        let lb = vector::length(b);

        let mut i = 0;
        while (i < la) {
            vector::push_back(&mut out, *vector::borrow(a, i));
            i = i + 1;
        };
        let mut j = 0;
        while (j < lb) {
            vector::push_back(&mut out, *vector::borrow(b, j));
            j = j + 1;
        };
        out
    }

    fun bytes_less(a: &vector<u8>, b: &vector<u8>): bool {
        let la = vector::length(a);
        let lb = vector::length(b);
        let lmin = if (la < lb) { la } else { lb };

        let mut i = 0;
        while (i < lmin) {
            let va = *vector::borrow(a, i);
            let vb = *vector::borrow(b, i);
            if (va < vb) return true;
            if (va > vb) return false;
            i = i + 1;
        };

        la < lb
    }
}