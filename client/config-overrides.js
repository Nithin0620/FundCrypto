const webpack = require('webpack');

module.exports = function override(config) {
  config.resolve.fallback = {
    ...(config.resolve.fallback || {}),
    http: require.resolve('stream-http'),
    https: require.resolve('https-browserify'),
    zlib: require.resolve('browserify-zlib'),
    stream: require.resolve('stream-browserify'),
    buffer: require.resolve('buffer/'),
    url: require.resolve('url/'),
    assert: require.resolve('assert/'),
    crypto: require.resolve('crypto-browserify'),
    os: require.resolve('os-browserify/browser'),
    path: require.resolve('path-browserify'),
    vm: require.resolve('vm-browserify'),
    fs: false,
    net: false,
    tls: false,
  };
  config.plugins = [
    ...(config.plugins || []),
    new webpack.ProvidePlugin({
      Buffer: ['buffer', 'Buffer'],
      process: 'process/browser.js',
    }),
  ];
  config.ignoreWarnings = [/Failed to parse source map/];
  return config;
};
