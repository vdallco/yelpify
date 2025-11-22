import type { FromSchema } from 'json-schema-to-ts';
import * as schemas from './schemas';

export type Oauth2RevokeFormDataParam = FromSchema<typeof schemas.Oauth2Revoke.formData>;
export type Oauth2RevokeResponse200 = FromSchema<typeof schemas.Oauth2Revoke.response['200']>;
export type Oauth2RevokeResponse400 = FromSchema<typeof schemas.Oauth2Revoke.response['400']>;
export type Oauth2RevokeResponse429 = FromSchema<typeof schemas.Oauth2Revoke.response['429']>;
export type Oauth2RevokeResponse500 = FromSchema<typeof schemas.Oauth2Revoke.response['500']>;
export type Oauth2TokenFormDataParam = FromSchema<typeof schemas.Oauth2Token.formData>;
export type Oauth2TokenResponse200 = FromSchema<typeof schemas.Oauth2Token.response['200']>;
export type Oauth2TokenResponse400 = FromSchema<typeof schemas.Oauth2Token.response['400']>;
export type Oauth2TokenResponse429 = FromSchema<typeof schemas.Oauth2Token.response['429']>;
export type Oauth2TokenResponse500 = FromSchema<typeof schemas.Oauth2Token.response['500']>;
export type Oauth2TokenV3FormDataParam = FromSchema<typeof schemas.Oauth2TokenV3.formData>;
export type Oauth2TokenV3Response200 = FromSchema<typeof schemas.Oauth2TokenV3.response['200']>;
export type Oauth2TokenV3Response400 = FromSchema<typeof schemas.Oauth2TokenV3.response['400']>;
export type Oauth2TokenV3Response429 = FromSchema<typeof schemas.Oauth2TokenV3.response['429']>;
export type Oauth2TokenV3Response500 = FromSchema<typeof schemas.Oauth2TokenV3.response['500']>;
