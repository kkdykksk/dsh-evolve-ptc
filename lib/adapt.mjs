/** 与上游 deep-ptc-mode 同构的 ctx 适配层：只替换指定服务面，其余透传。 */
export function adaptContext(ctx, faces = {}) {
  const face = (target, key) => {
    const value = Reflect.get(target, key, target);
    if (Object.hasOwn(faces, key) && faces[key] !== undefined && faces[key] !== null && value !== undefined) {
      return faces[key](value);
    }
    return typeof value === 'function' ? value.bind(target) : value;
  };
  return new Proxy(ctx, {
    get(target, key) {
      if (key === 'inject' && typeof target.inject === 'function') {
        return (dependencies, callback) => target.inject(dependencies, child => callback(new Proxy(child, { get: face })));
      }
      return face(target, key);
    },
  });
}

export function registering(tools, wrap) {
  if (!tools || typeof tools.register !== 'function') return tools;
  return new Proxy(tools, {
    get(target, key) {
      if (key === 'register') return (definition, ...options) => target.register(wrap(definition), ...options);
      const value = Reflect.get(target, key, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}
