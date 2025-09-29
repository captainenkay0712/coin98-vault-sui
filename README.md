# Coin98 Vault Sui

A Move + TypeScript project for Coin98 Vault on Sui. It contains:
- Move modules under `sources/`
- TypeScript helpers and tests under `services/` and `tests/`

This README guides you to run on localnet for development and testing, and how to configure for mainnet deployment.


## Prerequisites
- Node.js >= 18 and npm
- Sui CLI >= 1.30 (has `sui` binary)
- Git


## Install dependencies
```bash
npm install
```


## Project structure
- `sources/` — Move modules (e.g. `core/factory.move`, `core/vault.move`, etc.)
- `services/` — TS utilities and constants used by tests
  - `services/vault.constants.ts` — Network/package IDs and error code mappings
  - `services/utils.helper.ts` — Common Sui client helpers
  - `services/merkle.helper.ts` — Merkle root/proof utilities for redeem tests
- `tests/main_flow.spec.ts` — End-to-end tests executed with Vitest


## Move contracts overview
The package implements a Factory/Vault pattern:

- `core/factory.move`
  - `Factory` shared object holding fee config, owner state, and created vaults.
  - Key callable functions:
    - `create_factory(owner: address, ctx: &mut TxContext): address`
    - `create_vault(factory: &mut Factory, owner: address, ctx: &mut TxContext): address`
    - `set_fee(factory: &mut Factory, fees: &mut fees::Fees, fee: u64, reward: u64, ctx: &mut TxContext)`
    - `withdraw(factory: &Factory, fees: &mut fees::Fees, destination: address, amount: u64, ctx: &mut TxContext)`
    - Ownership utilities: `transfer_ownership`, `accept_ownership`, `owner`, `pending_owner`.

- `core/vault.move`
  - `Vault` shared object representing an airdrop/distribution event manager with Merkle proofs.
  - Key callable functions (names as implemented in the module):
    - `set_admins`, `create_event`, `set_event_status`
    - `redeem` (verifies Merkle proof, moves coins, records redemption, accrues fees/reward)
    - `withdraw_receiving_coin_from_event`, `withdraw_sending_coin_from_event`
    - `withdraw_reward` (owner/admin reward withdrawal)

- `core/fees.move`, `core/ownable2step.move`, `core/shared.move`, `core/constant.move` — supporting modules for fee accounting, ownership, and shared helpers.

Error codes are defined in the respective modules. For convenience in tests, see mappings in `services/vault.constants.ts::ERRORS`.


## Run on localnet (development + tests)
Start a fresh localnet with faucet in a new terminal:

```bash
sui start --with-faucet --force-regenesis
```

This launches a local validator and faucet, wiping previous local state. Endpoints:
- Fullnode JSON-RPC: `http://127.0.0.1:9000`
- Faucet: `http://127.0.0.1:9123`

The tests already use `getFullnodeUrl('localnet')` and the local faucet via `getFaucetHost('localnet')`.


## Build and publish the Move package (localnet)
This step deploys the contracts to your localnet so you can interact with them or run targeted scripts:

```bash
# From the project root
cd coin98_vault_sui
sui client publish --gas-budget 500000000
```
After publishing, note the `PackageID` and any created object IDs (e.g., TreasuryCaps) if you plan to run scripts.


## Testing (localnet)
Run the full E2E test suite with Vitest:

```bash
npm run test:ts
```

Before running tests, update `services/vault.constants.ts` to match your current localnet deployment:
- `VAULT_PACKAGE_ID` — package ID from your latest publish output
- `TREASURY_CAP_A_ID`, `TREASURY_CAP_B_ID` — TreasuryCap object IDs for `token_a` and `token_b`

Example (use your actual values):
```ts
const VAULT_PACKAGE_ID = '0x<your-package-id>';
const TREASURY_CAP_A_ID = '0x<treasury-cap-token-a>';
const TREASURY_CAP_B_ID = '0x<treasury-cap-token-b>';
```

Notes:
- Tests faucet SUI to generated accounts automatically.
- If you restart localnet with `--force-regenesis`, re-publish and update constants.


## Run the test suite on localnet
With localnet running (and after `npm install`):
```bash
npm run test:ts
```
Notes:
- Tests automatically faucet SUI to several generated accounts using `requestSuiFromFaucetV2`.
- The tests mint mock tokens using the `TREASURY_CAP_*` object IDs.
- If a test fails because of mismatched IDs, re-check `services/vault.constants.ts`.


## Common localnet troubleshooting
- If you see errors like "invalid fees object" or incorrect error codes:
  - Re-check that `VAULT_PACKAGE_ID` and `TREASURY_CAP_*` are from the latest publish output.
  - Ensure your localnet is fresh. You can restart `sui start` (this wipes local state). Then publish again and update constants.
- If balance deltas look smaller than expected when withdrawing SUI to the gas-paying address, remember: gas costs reduce the net delta. Our tests withdraw to a different recipient to avoid this skew.


## Configure for mainnet
Mainnet has no faucet. You must manage keys, funding, and gas carefully.

1) Configure Sui client environment
- Ensure your Sui CLI has a mainnet RPC URL and an active address with sufficient SUI.
- Example to set the active environment (consult Sui docs for the exact current commands):
```bash
sui client envs                 # list environments
sui client new-env --alias mainnet --rpc https://fullnode.mainnet.sui.io:443
sui client switch --env mainnet
sui client active-address       # verify active address
```

2) Fund your deployer address on mainnet
- Acquire SUI on an exchange or bridge, then transfer to your active address.

3) Publish the package to mainnet
```bash
# From the project root
cd coin98_vault_sui
sui client publish --gas-budget 2000000000   # adjust as needed
```
Record the `PackageID` and any important object IDs from the output.

## License
Proprietary — Coin98. All rights reserved.
