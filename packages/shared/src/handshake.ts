export interface HelloMessage {
  type: "anet-one-hello";
  version: string;
  platform: string;
  arch: string;
  pid: number;
}

export interface HelloAckMessage {
  type: "anet-one-hello-ack";
  version: string;
  clientId: string;
}
