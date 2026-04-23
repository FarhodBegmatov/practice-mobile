const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

config.resolver.extraNodeModules = {
  // Mock react-native-fs which is required by TFJS-RN but not compatible with Expo Go
  'react-native-fs': path.resolve(__dirname, 'src', 'mocks', 'react-native-fs.js'),
};

// Ensure TFJS models are bundled as assets
config.resolver.assetExts.push('bin', 'model', 'json');

module.exports = config;
