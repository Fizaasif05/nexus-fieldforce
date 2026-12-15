export interface BrandingData {
  companyName: string;
  logoUrl: string | null;
  lightLogo: string | null;
  favicon: string | null;
}

export const DEFAULT_BRANDING: BrandingData = {
  companyName: 'Nexus FieldForce',
  logoUrl: null,
  lightLogo: null,
  favicon: '/favicon.ico',
};

export default DEFAULT_BRANDING;
