import { expect, test } from '@jest/globals';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { addPlaySigning } = require('../plugins/withPlaySigning.js');

const TEMPLATE = `android {
    signingConfigs {
        debug {
            storeFile file('debug.keystore')
        }
    }
    buildTypes {
        debug {
            signingConfig signingConfigs.debug
        }
        release {
            signingConfig signingConfigs.debug
            minifyEnabled false
        }
    }
}`;

test('release builds use the upload key only when it is provided', () => {
  const out: string = addPlaySigning(TEMPLATE);
  expect(out).toContain("if (project.hasProperty('PROFITSH_UPLOAD_STORE_FILE'))");
  // debug build type keeps the debug key
  expect(out).toMatch(/debug \{\n\s+signingConfig signingConfigs\.debug/);
  expect(out).toContain(
    "signingConfig project.hasProperty('PROFITSH_UPLOAD_STORE_FILE') ? signingConfigs.release : signingConfigs.debug",
  );
  // running it twice changes nothing
  expect(addPlaySigning(out)).toBe(out);
});

test('fails loudly if the Gradle template changes shape', () => {
  expect(() => addPlaySigning('android { }')).toThrow(/withPlaySigning/);
});
