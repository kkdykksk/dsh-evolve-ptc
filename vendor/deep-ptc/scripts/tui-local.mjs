// Used only by the root test command. Published TUI builds use their declared dependency.
import { registerHooks } from 'node:module';
import localPackage from './local-package.cjs';

registerHooks({
  resolve(specifier, context, next) {
    return next(localPackage(specifier) ?? specifier, context);
  },
});
