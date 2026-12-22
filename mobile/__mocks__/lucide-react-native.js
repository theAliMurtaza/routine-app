const React = require('react');
const { View } = require('react-native');

module.exports = new Proxy(
  {},
  {
    get(_target, prop) {
      if (prop === '__esModule') return true;
      return function MockLucideIcon(props) {
        return React.createElement(View, { ...props, accessibilityLabel: String(prop) });
      };
    },
  }
);
