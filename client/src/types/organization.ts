import { NewOrganization as NewOrganizationBackend } from '../../shared/zodSchemas';
import { Organization as OrganizationBackend } from '../../shared/schema';

export interface EPCI {
    id: string;
    name: string;
}

export type OrganizationType = 'CS' | 'EVS';

// Frontend form data type, derived from backend Zod schema
export type NewOrganizationForm = NewOrganizationBackend;

// Full Organization type from backend
export type Organization = OrganizationBackend;
