import fs from 'fs';
import path from 'path';
import {repository} from '@loopback/repository';
import {get, put, post, requestBody, response, HttpErrors} from '@loopback/rest';
import {authenticate} from '@loopback/authentication';
import {CompanySettings} from '../models';
import {CompanySettingsRepository} from '../repositories';

const LOGO_DIR = path.join(__dirname, '../../public/uploads/company');
const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/svg+xml',
]);

function ensureLogoDir() {
  if (!fs.existsSync(LOGO_DIR)) {
    fs.mkdirSync(LOGO_DIR, {recursive: true});
  }
}

function saveLogoDataUrl(dataUrl: string): string {
  const match = /^data:(image\/[\w+.-]+);base64,(.+)$/i.exec(dataUrl.trim());
  if (!match) {
    throw new HttpErrors.BadRequest('Invalid logo image data URL');
  }
  const mime = match[1].toLowerCase();
  if (!ALLOWED_IMAGE_MIMES.has(mime)) {
    throw new HttpErrors.BadRequest('Logo must be JPG, PNG, WEBP, or SVG');
  }
  const ext =
    mime === 'image/png'
      ? 'png'
      : mime === 'image/webp'
        ? 'webp'
        : mime === 'image/svg+xml'
          ? 'svg'
          : 'jpg';
  ensureLogoDir();
  const filename = `logo-${Date.now()}.${ext}`;
  fs.writeFileSync(path.join(LOGO_DIR, filename), Buffer.from(match[2], 'base64'));
  return `/uploads/company/${filename}`;
}

export class CompanySettingsController {
  constructor(
    @repository(CompanySettingsRepository)
    public companySettingsRepository: CompanySettingsRepository,
  ) {}

  /** Public — used on login, public enquiry, PDF exports before auth */
  @get('/api/company-settings')
  @response(200, {
    description: 'Company master settings singleton',
    content: {'application/json': {schema: {type: 'object'}}},
  })
  async getSettings(): Promise<CompanySettings> {
    return this.companySettingsRepository.getSingleton();
  }

  @authenticate('jwt')
  @put('/api/company-settings')
  @response(200, {
    description: 'Updated company settings',
    content: {'application/json': {schema: {type: 'object'}}},
  })
  async updateSettings(
    @requestBody({
      content: {
        'application/json': {
          schema: {
            type: 'object',
            properties: {
              companyName: {type: 'string'},
              address: {type: 'string'},
              email: {type: 'string'},
              phone: {type: 'string'},
              logoUrl: {type: 'string'},
              tagline: {type: 'string'},
              termsAndConditions: {type: 'string'},
            },
          },
        },
      },
    })
    body: Partial<CompanySettings>,
  ): Promise<CompanySettings> {
    if (!body.companyName?.trim()) {
      throw new HttpErrors.BadRequest('companyName is required');
    }
    await this.companySettingsRepository.updateById(1, {
      ...body,
      companyName: body.companyName.trim(),
      updatedAt: new Date().toISOString(),
    });
    return this.companySettingsRepository.getSingleton();
  }

  @authenticate('jwt')
  @post('/api/company-settings/upload-logo')
  @response(200, {
    description: 'Uploaded logo URL',
    content: {
      'application/json': {
        schema: {
          type: 'object',
          properties: {url: {type: 'string'}},
        },
      },
    },
  })
  async uploadLogo(
    @requestBody({
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['dataUrl'],
            properties: {dataUrl: {type: 'string'}},
          },
        },
      },
    })
    body: {dataUrl: string},
  ): Promise<{url: string}> {
    const url = saveLogoDataUrl(body.dataUrl);
    await this.companySettingsRepository.updateById(1, {
      logoUrl: url,
      updatedAt: new Date().toISOString(),
    });
    return {url};
  }
}
