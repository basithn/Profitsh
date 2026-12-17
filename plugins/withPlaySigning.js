/**
 * Release signing for Google Play.
 *
 * When the Gradle property PROFITSH_UPLOAD_STORE_FILE is set (the Play workflow sets it from
 * GitHub secrets through ORG_GRADLE_PROJECT_* env vars), release builds are signed with the
 * upload key. Otherwise they keep the debug key, so the sideloaded pilot APKs from Build.yml
 * still install over each other.
 */
const { withAppBuildGradle } = require('expo/config-plugins');

const MARK = 'PROFITSH_UPLOAD_STORE_FILE';

function addPlaySigning(gradle) {
  if (gradle.includes(MARK)) return gradle;

  const releaseUse = /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/;
  if (!releaseUse.test(gradle)) throw new Error('withPlaySigning: release signingConfig not found in app/build.gradle');
  gradle = gradle.replace(
    releaseUse,
    `$1signingConfig project.hasProperty('${MARK}') ? signingConfigs.release : signingConfigs.debug`,
  );

  const configs = /signingConfigs\s*\{\n/;
  if (!configs.test(gradle)) throw new Error('withPlaySigning: signingConfigs block not found in app/build.gradle');
  return gradle.replace(
    configs,
    `signingConfigs {
        if (project.hasProperty('${MARK}')) {
            release {
                storeFile file(project.property('${MARK}'))
                storePassword project.property('PROFITSH_UPLOAD_STORE_PASSWORD')
                keyAlias project.property('PROFITSH_UPLOAD_KEY_ALIAS')
                keyPassword project.property('PROFITSH_UPLOAD_KEY_PASSWORD')
            }
        }
`,
  );
}

module.exports = function withPlaySigning(config) {
  return withAppBuildGradle(config, (c) => {
    c.modResults.contents = addPlaySigning(c.modResults.contents);
    return c;
  });
};
module.exports.addPlaySigning = addPlaySigning;
