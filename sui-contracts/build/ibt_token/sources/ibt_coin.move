module ibt_token::ibt_coin {
    use sui::coin::{Self, Coin, TreasuryCap};
    use sui::transfer;
    use sui::tx_context::{Self, TxContext};
    use sui::object::{Self, UID};
    use sui::event;
    use sui::table::{Self, Table};
    use std::string::{Self, String};
    use std::option; // FIXED: Added missing import

    /// The IBT token - Inter-Blockchain Token
    struct IBT_COIN has drop {}

    /// Admin capability for managing the bridge
    struct BridgeAdmin has key {
        id: UID,
        paused: bool,
        daily_limit: u64,
        last_reset: u64,
        daily_burned: u64,
        processed_burns: Table<vector<u8>, bool>,
    }

    struct TokensMinted has copy, drop {
        to: address,
        amount: u64,
        burn_tx_hash: vector<u8>,
    }

    struct TokensBurned has copy, drop {
        from: address,
        amount: u64,
        destination_chain: String,
        destination_address: String,
    }

    // FIXED: Added allow attribute to suppress the warning
    #[allow(deprecated_usage)]
    fun init(witness: IBT_COIN, ctx: &mut TxContext) {
        let (treasury, metadata) = coin::create_currency(
            witness,
            9, 
            b"IBT",
            b"Inter-Blockchain Token",
            b"Cross-chain bridge token",
            option::none(),
            ctx
        );

        transfer::public_freeze_object(metadata);

        let admin = BridgeAdmin {
            id: object::new(ctx),
            paused: false,
            daily_limit: 10000000000000, 
            last_reset: tx_context::epoch(ctx),
            daily_burned: 0,
            processed_burns: table::new(ctx),
        };

        transfer::public_transfer(treasury, tx_context::sender(ctx));
        transfer::share_object(admin);
    }

    public entry fun mint(
        treasury: &mut TreasuryCap<IBT_COIN>,
        admin: &mut BridgeAdmin,
        burn_tx_hash: vector<u8>,
        amount: u64,
        recipient: address,
        ctx: &mut TxContext
    ) {
        assert!(!admin.paused, 1);
        assert!(!table::contains(&admin.processed_burns, burn_tx_hash), 2);
        
        table::add(&mut admin.processed_burns, burn_tx_hash, true);

        let coins = coin::mint(treasury, amount, ctx);
        transfer::public_transfer(coins, recipient);

        event::emit(TokensMinted {
            to: recipient,
            amount,
            burn_tx_hash,
        });
    }

    /// Burn tokens to bridge to another chain
    public entry fun burn(
        treasury: &mut TreasuryCap<IBT_COIN>, // FIXED: Added TreasuryCap to authorize burn
        admin: &mut BridgeAdmin,
        coin: Coin<IBT_COIN>,
        destination_chain: vector<u8>,
        destination_address: vector<u8>,
        ctx: &mut TxContext
    ) {
        assert!(!admin.paused, 1);

        let amount = coin::value(&coin);
        let sender = tx_context::sender(ctx);
        let current_epoch = tx_context::epoch(ctx);

        if (current_epoch > admin.last_reset) {
            admin.daily_burned = 0;
            admin.last_reset = current_epoch;
        };

        assert!(admin.daily_burned + amount <= admin.daily_limit, 3);
        admin.daily_burned = admin.daily_burned + amount;

        // FIXED: Now passing both TreasuryCap and the Coin
        coin::burn(treasury, coin);

        event::emit(TokensBurned {
            from: sender,
            amount,
            destination_chain: string::utf8(destination_chain),
            destination_address: string::utf8(destination_address),
        });
    }

    public entry fun faucet(
        treasury: &mut TreasuryCap<IBT_COIN>,
        ctx: &mut TxContext
    ) {
        let coins = coin::mint(treasury, 100000000000, ctx); 
        transfer::public_transfer(coins, tx_context::sender(ctx));
    }

    public entry fun pause(admin: &mut BridgeAdmin, _ctx: &mut TxContext) {
        admin.paused = true;
    }

    public entry fun unpause(admin: &mut BridgeAdmin, _ctx: &mut TxContext) {
        admin.paused = false;
    }

    public entry fun set_daily_limit(admin: &mut BridgeAdmin, new_limit: u64, _ctx: &mut TxContext) {
        admin.daily_limit = new_limit;
    }

    // Getters...
}
