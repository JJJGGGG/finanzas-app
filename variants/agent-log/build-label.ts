import type * as Real from '@/utils/build-label';

/** Found by the release-bundle check (`npm run check:release`): it must never be in a normal build. */
export const BUILD_VARIANT_MARKER = '__BUILD_VARIANT_AGENT_LOG__';

/** Names the agent-log variant in the drawer's version line, so a variant build is never mistaken for the normal app. */
export const getBuildLabel: typeof Real.getBuildLabel = () => 'AGENT-LOG';
