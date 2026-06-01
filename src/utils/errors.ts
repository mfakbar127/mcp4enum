export class MCP4EnumError extends Error {
  public readonly exitCode: number;

  constructor(message: string, exitCode: number = 1) {
    super(message);
    this.name = 'MCP4EnumError';
    this.exitCode = exitCode;
  }
}

export class ValidationError extends MCP4EnumError {
  constructor(message: string) {
    super(message, 2);
    this.name = 'ValidationError';
  }
}

export class ConnectionError extends MCP4EnumError {
  constructor(message: string) {
    super(message, 1);
    this.name = 'ConnectionError';
  }
}

export class ProtocolError extends MCP4EnumError {
  constructor(message: string) {
    super(message, 1);
    this.name = 'ProtocolError';
  }
}
