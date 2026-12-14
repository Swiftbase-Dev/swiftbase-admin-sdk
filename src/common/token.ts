export default class Token {
  #token: string;
  #type: string;
  #expiration: number;

  constructor(token: string, type: string, expiration?: number) {
    this.#token = token;
    this.#type = type;
    if (expiration) {
      this.#expiration = expiration;
    } else {
      this.#expiration = this.decodeExpiration(token);
    }
  }

  private decodeExpiration(token: string): number {
    try {
      const part = token.split(".")[1];
      if (!part) return 0;
      const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
      const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
      const payload = JSON.parse(atob(padded));
      return typeof payload.exp === "number" ? payload.exp * 1000 : 0;
    } catch (e) {
      // Return 0 if decoding fails to mark token as invalid/expired
      return 0;
    }
  }

  /**
   * Getter for the raw token
   *
   * @returns {string} The token
   */
  value() {
    return this.#token;
  }

  /**
   * Checks if the token is valid and not expired
   *
   * @returns {boolean} True if the token is valid, false otherwise
   */
  isValid() {
    return this.#expiration > Date.now();
  }

  /**
   * Checks if the token is an access token
   *
   * @returns {boolean} True if the token is an access token, false otherwise
   */
  isAccessToken() {
    return this.#type === "access";
  }

  /**
   * Checks if the token is a refresh token
   *
   * @returns {boolean} True if the token is a refresh token, false otherwise
   */
  isRefreshToken() {
    return this.#type === "refresh";
  }
}
