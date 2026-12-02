const usarPostgres = !!process.env.DATABASE_URL;

export default {
  test: {
    env: usarPostgres ? {} : { DATABASE_FILE: ':memory:' },
    fileParallelism: false,
    server: {
      deps: {
        external: ['pg']
      }
    }
  }
};
