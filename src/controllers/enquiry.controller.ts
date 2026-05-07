import {
  Count,
  CountSchema,
  Filter,
  repository,
  Where,
} from '@loopback/repository';
import {
  post,
  param,
  get,
  getModelSchemaRef,
  patch,
  del,
  requestBody,
  response,
  HttpErrors,
} from '@loopback/rest';
import {Enquiry} from '../models';
import {EnquiryRepository, CustomerMasterRepository, RoleRepository, RolePermissionRepository} from '../repositories';
import {authenticate} from '@loopback/authentication';
import {inject} from '@loopback/core';
import {SecurityBindings, UserProfile} from '@loopback/security';
import {EnquiryItem} from '../models';


export class EnquiryController {
  constructor(
    @repository(EnquiryRepository)
    public enquiryRepository: EnquiryRepository,
    @repository(CustomerMasterRepository)
    public customerMasterRepository: CustomerMasterRepository,
    @repository(RoleRepository)
    public roleRepository: RoleRepository,
    @repository(RolePermissionRepository)
    public rolePermissionRepository: RolePermissionRepository,
  ) {}

  @post('/api/enquiries')
  @response(200, {
    description: 'Enquiry model instance',
    content: {'application/json': {schema: getModelSchemaRef(Enquiry)}},
  })
  async create(
    @requestBody({
      content: {
        'application/json': {
          schema: {type: 'object', additionalProperties: true},
        },
      },
    })
    enquiry: any,
    @inject(SecurityBindings.USER, {optional: true}) currentUser?: UserProfile,
  ): Promise<Enquiry> {
    
    // 1. Determine if it's self-service
    const isSelfService = enquiry.selfService ?? false;
    
    // 2. Customer Auto-Check/Creation
    let customerId = enquiry.customerMasterId;
    console.log(`[Enquiry] Processing customer. Input ID: ${customerId}, Email: ${enquiry.email}`);
    
    if (!customerId && enquiry.email && enquiry.email.trim() !== '') {
      const existingCustomer = await this.customerMasterRepository.findOne({
        where: {email: enquiry.email.trim()}
      });
      
      if (existingCustomer) {
        console.log(`[Enquiry] Found existing customer: ${existingCustomer.customerId}`);
        customerId = existingCustomer.customerId;
      } else {
        console.log(`[Enquiry] Creating new customer for email: ${enquiry.email}`);
        // Create new customer if not found
        // company name is client name, Full Name is contact person name
        const customerName = enquiry.companyName || enquiry.customerName;
        if (!customerName) {
          throw new HttpErrors.BadRequest('Customer/Company name is required for new email addresses.');
        }
        
        try {
          const newCustomer = await this.customerMasterRepository.create({
            customerName: customerName.trim(),
            contactPerson: enquiry.customerName ? enquiry.customerName.trim() : undefined,
            email: enquiry.email.trim(),
            phone: enquiry.phone ? enquiry.phone.trim() : undefined,
            address: enquiry.companyAddress ? enquiry.companyAddress.trim() : undefined,
            isActive: true
          });
          customerId = newCustomer.customerId;
          console.log(`[Enquiry] New customer created with ID: ${customerId}`);
        } catch (err) {
          console.error('[Enquiry] Failed to create customer:', err);
          throw new HttpErrors.InternalServerError('Failed to create customer record. Please check if the email is already in use by another company.');
        }
      }
    }

    // 3. Extract items and clean data
    const items = enquiry.items || [];
    const navigationalProperties = ['items', 'customerMaster', 'fabric', 'lightSource', 'assignee'];
    navigationalProperties.forEach(prop => delete enquiry[prop]);

    const createdEnquiry = await this.enquiryRepository.create({
      ...enquiry,
      customerMasterId: customerId,
      selfService: isSelfService,
      createdBy: enquiry.createdBy || currentUser?.username || currentUser?.name || (isSelfService ? 'Customer' : 'Staff'),
      status: 1, // Default to Pending
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // 4. Create Items
    if (items.length > 0) {
      for (const item of items) {
        const itemData = {...item};
        const itemNavProps = ['id', 'enquiryId', 'fabric', 'color', 'processRoutes'];
        itemNavProps.forEach(prop => delete itemData[prop]);
        await this.enquiryRepository.items(createdEnquiry.id).create(itemData);
      }
    }

    return createdEnquiry;

  }

  @authenticate('jwt')
  @get('/api/enquiries/count')
  @response(200, {
    description: 'Enquiry model count',
    content: {'application/json': {schema: CountSchema}},
  })
  async count(
    @param.where(Enquiry) where?: Where<Enquiry>,
  ): Promise<Count> {
    return this.enquiryRepository.count(where);
  }

  @authenticate('jwt')
  @get('/api/enquiries')
  @response(200, {
    description: 'Array of Enquiry model instances',
    content: {
      'application/json': {
        schema: {
          type: 'array',
          items: getModelSchemaRef(Enquiry, {includeRelations: true}),
        },
      },
    },
  })
  async find(
    @param.filter(Enquiry) filter?: Filter<Enquiry>,
  ): Promise<Enquiry[]> {
    return this.enquiryRepository.find(filter);
  }

  @authenticate('jwt')
  @patch('/api/enquiries/{id}')
  @response(204, {
    description: 'Enquiry PATCH success',
  })
  async updateById(
    @param.path.number('id') id: number,
    @requestBody({
      content: {
        'application/json': {
          schema: {type: 'object', additionalProperties: true},
        },
      },
    })
    enquiry: any,
    @inject(SecurityBindings.USER) currentUser: UserProfile,
  ): Promise<void> {
    
    // 1. Extract items to handle separately
    const items = enquiry.items;
    
    // 2. Remove all navigational/relational properties from the main enquiry object
    const navigationalProperties = ['items', 'customerMaster', 'fabric', 'lightSource', 'assignee'];
    navigationalProperties.forEach(prop => delete enquiry[prop]);

    // 3. Update main enquiry record
    await this.enquiryRepository.updateById(id, {
      ...enquiry,
      updatedAt: new Date().toISOString(),
    });

    // 4. Update items (Sync pattern: delete all and recreate)
    if (items !== undefined) {
      // First delete all existing items for this enquiry
      await this.enquiryRepository.items(id).delete();
      
      // Then create the new set of items
      if (items.length > 0) {
        for (const item of items) {
          // Remove navigational data from item to avoid similar errors
          const itemData = {...item};
          const itemNavProps = ['id', 'enquiryId', 'fabric', 'color', 'processRoutes'];
          itemNavProps.forEach(prop => delete itemData[prop]);
          
          await this.enquiryRepository.items(id).create(itemData);
        }
      }
    }
  }

  @authenticate('jwt')
  @del('/api/enquiries/{id}')
  @response(204, {
    description: 'Enquiry DELETE success',
  })
  async deleteById(@param.path.number('id') id: number): Promise<void> {
    await this.enquiryRepository.deleteById(id);
  }
}
