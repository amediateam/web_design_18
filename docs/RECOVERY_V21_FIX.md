# V2.1 preview package isolation

CI 49946003606 / job 153945758854 failed Next build on two external route JSON imports. Installed Next 16.5.2 and React 19.3.1 are preview versions only. Fix: local exact copy of historical route inventory, checked by cmp before build; pin observed preview dependency versions. Prior failure retained in CI. No root Vite changes. Browser tests still require successful rerun.
