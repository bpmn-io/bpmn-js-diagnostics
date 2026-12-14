import { use } from 'chai';

import sinonChai from 'sinon-chai';

use(sinonChai);

const allTests = import.meta.webpackContext('.', {
  recursive: true,
  regExp: /Spec\.js$/
});

allTests.keys().forEach(allTests);
