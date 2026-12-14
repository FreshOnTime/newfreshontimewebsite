const React = require('react');

function Icon(props) {
  return React.createElement('span', props);
}

module.exports = new Proxy(
  { __esModule: true },
  { get: (target, prop) => (prop in target ? target[prop] : Icon) },
);
