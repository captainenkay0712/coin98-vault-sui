module coin98_vault_sui::admin {
    const ERROR_ADMIN_ONLY_ADMIN: u64 = 201;

    public struct Admins has key, store {
        id: UID,
        admins: vector<address>,
    }

    public(package) fun new(owner: address, ctx: &mut TxContext): Admins {
        let admins: vector<address> = vector::singleton(owner);

        Admins {
            id: object::new(ctx),
            admins: admins,
        }
    }

    public(package) fun assert_only_admin(admins: &Admins, admin: address) {
        assert!(is_admin(admins, admin), ERROR_ADMIN_ONLY_ADMIN);
    }

    public(package) fun is_admin(admins: &Admins, admin: address): bool {
        vector::contains(&admins.admins, &admin)
    }

    public(package) fun set_admins(admins: &mut Admins, new_admins: vector<address>) {
        admins.admins = new_admins;
    }

    public(package) fun admins(admins: &Admins): vector<address> {
        admins.admins
    }
}