use scd_keychain::{
    DEV_KEYCHAIN_SUFFIX, KEYCHAIN_SUFFIX, KeyName, KeychainConfig, RELEASE_KEYCHAIN_SUFFIX,
};

#[test]
fn system_config_uses_chat_service_name_and_covers_all_key_names() {
    assert_eq!(RELEASE_KEYCHAIN_SUFFIX, ".chat");
    assert_eq!(DEV_KEYCHAIN_SUFFIX, ".chat.dev");
    if cfg!(debug_assertions) {
        assert_eq!(KEYCHAIN_SUFFIX, ".chat.dev");
    } else {
        assert_eq!(KEYCHAIN_SUFFIX, ".chat");
    }

    let dir = tempfile::tempdir().unwrap();
    let db = dir.path().join("chat.db");
    let cfg = KeychainConfig::system("app.byazen.desktop", dir.path(), &db);
    let expected = if cfg!(debug_assertions) {
        "app.byazen.desktop.chat.dev"
    } else {
        "app.byazen.desktop.chat"
    };
    assert_eq!(cfg.service, expected);
    assert_eq!(cfg.dir, dir.path());
    assert_eq!(cfg.database, db);
    assert_eq!(
        KeyName::ALL,
        [
            KeyName::Database,
            KeyName::DeviceId,
            KeyName::DeviceAuth,
            KeyName::DeviceBox,
        ]
    );
}
