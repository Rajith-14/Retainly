package com.Retainly.service;

/**
 * Thrown when Google rejects our stored refresh token with
 * `invalid_grant` ("Token has been expired or revoked").
 *
 * This happens when:
 *  - the user revoked Retainly's access from their Google
 *    Account permissions page, or
 *  - the OAuth consent screen is still in "Testing" mode in
 *    Google Cloud Console, in which case Google auto-expires
 *    refresh tokens after about 7 days, or
 *  - the user changed their Google password / had a security
 *    event that Google responded to by revoking tokens, or
 *  - the per-client refresh-token limit (50 per user) was
 *    exceeded and this token got silently invalidated.
 *
 * Whenever this is thrown, GmailService has already cleared
 * the dead tokens and marked the GmailConnection as
 * disconnected in the database - callers should NOT retry the
 * refresh, they should surface a "please reconnect Gmail"
 * action to the user.
 */
public class GmailReauthRequiredException extends RuntimeException {

    public GmailReauthRequiredException(String message) {
        super(message);
    }

    public GmailReauthRequiredException(String message, Throwable cause) {
        super(message, cause);
    }
}