declare module 'unzipper' {
  interface Entry {
    path: string;
    type: string;
    buffer(): Promise<Buffer>;
  }

  interface Directory {
    files: Entry[];
  }

  const Open: {
    buffer(buffer: Buffer): Promise<Directory>;
  };

  export { Open, Entry, Directory };
  export default { Open };
}
