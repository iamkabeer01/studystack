// The same static export can be hosted at a domain root or a Pages project path.
import {basePath} from './paths.mjs';

export default { output: 'export', basePath, devIndicators: false, poweredByHeader: false, experimental: { cpus: 4 } };
