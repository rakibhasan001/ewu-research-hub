<?php

$localConfigPath = __DIR__ . '/db.local.php';
$localConfig = [];

if (is_file($localConfigPath)) {
    $loadedConfig = require $localConfigPath;

    if (!is_array($loadedConfig)) {
        throw new RuntimeException('The local database configuration must return an array.');
    }

    $localConfig = $loadedConfig;
}

$readSetting = static function (
    string $environmentKey,
    string $configKey,
    ?string $default = null
) use ($localConfig): ?string {
    $environmentValue = getenv($environmentKey);
    if ($environmentValue !== false) {
        return $environmentValue;
    }

    if (array_key_exists($configKey, $localConfig)) {
        $configValue = $localConfig[$configKey];
        if (!is_string($configValue) && !is_numeric($configValue)) {
            throw new RuntimeException('Invalid local database configuration value.');
        }

        return (string) $configValue;
    }

    return $default;
};

$dbHost = $readSetting('DB_HOST', 'host', '127.0.0.1');
$dbPortValue = $readSetting('DB_PORT', 'port', '3306');
$dbName = $readSetting('DB_NAME', 'database', 'ewu_research_hub');
$dbUser = $readSetting('DB_USER', 'username', 'ewu_app');
$dbPassword = $readSetting('DB_PASSWORD', 'password');

if ($dbPassword === null) {
    throw new RuntimeException('Database password is not configured.');
}

if ($dbHost === '' || $dbName === '' || $dbUser === '') {
    throw new RuntimeException('Database host, name, and username must not be empty.');
}

$dbPort = filter_var(
    $dbPortValue,
    FILTER_VALIDATE_INT,
    ['options' => ['min_range' => 1, 'max_range' => 65535]]
);

if ($dbPort === false) {
    throw new RuntimeException('Database port must be between 1 and 65535.');
}

return [
    'host' => $dbHost,
    'port' => $dbPort,
    'database' => $dbName,
    'username' => $dbUser,
    'password' => $dbPassword,
];
