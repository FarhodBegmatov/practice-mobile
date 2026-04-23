module.exports = {
  mkdir: () => Promise.resolve(),
  moveFile: () => Promise.resolve(),
  copyFile: () => Promise.resolve(),
  pathForBundle: () => '',
  pathForGroup: () => '',
  getFSInfo: () => Promise.resolve({}),
  getAllExternalFilesDirs: () => Promise.resolve([]),
  unlink: () => Promise.resolve(),
  exists: () => Promise.resolve(false),
  readFile: () => Promise.resolve(''),
  writeFile: () => Promise.resolve(),
  appendFile: () => Promise.resolve(),
  // Add other methods if TFJS calls them, but these are the most common
};
