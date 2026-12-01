import {Config} from '@remotion/cli/config';

Config.setCodec('h264');
Config.setPixelFormat('yuv420p');
// Output overwrite is intentionally not enabled by default.
// The production renderer must require explicit overwrite approval.
