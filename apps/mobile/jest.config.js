// Jest config for the driver app. The `jest-expo` preset wires up the
// babel-preset-expo transform and react-native module resolution, so unit tests
// can import app source that pulls in `react-native` and the `@routepulse/shared`
// workspace package without going through a Metro bundle. Tests are pure logic
// (no component rendering), so no extra setup files are needed.
module.exports = {
  preset: 'jest-expo',
};
