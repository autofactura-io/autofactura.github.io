<xsl:stylesheet version="1.0"
    xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
    xmlns="http://www.w3.org/1999/xhtml"
    xmlns:xo="http://panax.io/xover"
    xmlns:session="http://panax.io/session"
    xmlns:meta="http://panax.io/site/meta"
    xmlns:js="http://panax.io/languages/javascript"
    xmlns:login="http://widgets.panaxbi.com/login"
    exclude-result-prefixes="session login js">
    <xsl:import href="widgets/login.xslt?v=20261205_login_center"/>
    <xsl:param name="session:login_error"/>
    <xsl:param name="login:card" select="true()"/>
    <xsl:param name="login:card-logo" select="'assets/logotype.png'"/>
    <xsl:param name="login:card-logo-alt" select="'Autofactura'"/>
    <xsl:attribute-set name="login:widget">
        <xsl:attribute name="style">background: #eef3f8 url(assets/background.jpg) center / cover no-repeat</xsl:attribute>
    </xsl:attribute-set>
    <xsl:param name="login:script-src" select="'widgets/login.js'"/>
    <xsl:template match="*" mode="login:attributes">
        <xsl:attribute name="id">autofactura-login-view</xsl:attribute>
        <xsl:attribute name="class">login autofactura-login</xsl:attribute>
    </xsl:template>
    <xsl:template name="login:card-form">
        <form class="form-signin" onsubmit="event.preventDefault(); iniciarSesionAutofactura(this);">
            <div class="login-field">
                <label for="username">Usuario</label>
                <input id="username" name="UserName" type="text" class="form-control" autocomplete="username" required="required" value="{$session:user_login}"/>
            </div>
            <div class="login-field">
                <label for="password">Contraseña</label>
                <input id="password" name="Password" type="password" class="form-control" autocomplete="current-password" required="required"/>
            </div>
            <p role="alert" class="text-danger small mb-0" aria-live="polite"><xsl:value-of select="$session:login_error"/></p>
            <xsl:call-template name="login:submit-button"/>
        </form>
    </xsl:template>
</xsl:stylesheet>
