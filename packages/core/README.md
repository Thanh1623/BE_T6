# @ncptsp/core (vendor)

Chỉ `dist/*.cjs` đã bundle. Nguồn: `ncptsp/src/lib` qua `ncptsp/packages/ncptsp-core`.

```bash
# có sibling Next
cd BE_T6 && pnpm run build:core

# từ ncptsp
cd ncptsp && pnpm run sync:core
```

Commit `dist/*.cjs` sau mỗi lần đổi lib/shim. Máy deploy không cần repo Next.
