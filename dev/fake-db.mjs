// In-memory stand-in for the platform database client. Local checks only.
export function createFakeDatabase(seed = []) {
  let rows = seed.map(row => ({ ...row }));

  class Query {
    constructor() {
      this.mode = 'select';
      this.filters = [];
      this.orders = [];
      this.limitSize = null;
      this.insertRow = null;
    }

    select() { return this; }

    insert(row) {
      this.mode = 'insert';
      this.insertRow = { ...row };
      return this;
    }

    delete() {
      this.mode = 'delete';
      return this;
    }

    eq(column, value) {
      this.filters.push([column, value]);
      return this;
    }

    order(column, { ascending = true } = {}) {
      this.orders.push([column, ascending]);
      return this;
    }

    limit(size) {
      this.limitSize = size;
      return this;
    }

    async execute() {
      if (this.mode === 'insert') {
        rows.push(this.insertRow);
        return { data: null, error: null };
      }
      const matches = row => this.filters.every(([column, value]) => row[column] === value);
      if (this.mode === 'delete') {
        const deleted = rows.filter(matches);
        rows = rows.filter(row => !matches(row));
        return { data: deleted.map(row => ({ ...row })), error: null };
      }
      let data = rows.filter(matches);
      for (const [column, ascending] of [...this.orders].reverse()) {
        data = data.slice().sort((a, b) => {
          if (a[column] === b[column]) return 0;
          return (a[column] < b[column] ? -1 : 1) * (ascending ? 1 : -1);
        });
      }
      if (this.limitSize !== null) data = data.slice(0, this.limitSize);
      return { data: data.map(row => ({ ...row })), error: null };
    }

    then(resolve, reject) {
      return this.execute().then(resolve, reject);
    }
  }

  return {
    from(name) {
      if (name !== 'contact_messages') throw new Error('unknown_table');
      return new Query();
    },
    snapshot() {
      return rows.map(row => ({ ...row }));
    },
  };
}
