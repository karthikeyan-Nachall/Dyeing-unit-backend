import {BootMixin} from '@loopback/boot';
import {ApplicationConfig} from '@loopback/core';
import {
  RestExplorerBindings,
  RestExplorerComponent,
} from '@loopback/rest-explorer';
import {RepositoryMixin} from '@loopback/repository';
import {RestApplication} from '@loopback/rest';
import {ServiceMixin} from '@loopback/service-proxy';
import {SfDataSource} from './datasources/sf.datasource';
import path from 'path';
import {MySequence} from './sequence';
import {RateCalculatorService, CustomUserService} from './services';
import {AuthenticationComponent} from '@loopback/authentication';
import {
  JWTAuthenticationComponent,
  UserServiceBindings,
  TokenServiceBindings,
} from '@loopback/authentication-jwt';
import { BrandMasterRepository } from './repositories/brand-master.repository';
import { MlrMasterRepository } from './repositories/mlr-master.repository';
import { OrderRepository } from './repositories/order.repository';
import { ProcessStageMasterRepository } from './repositories/process-stage-master.repository';
import { ChemicalMasterRepository } from './repositories/chemical-master.repository';
import { DyeMasterRepository } from './repositories/dye-master.repository';
import { CustomerMasterRepository } from './repositories/customer-master.repository';
import { ChemicalUsageRepository } from './repositories/chemical-usage.repository';
import { ColorMasterRepository } from './repositories/color-master.repository';
import { FabricMasterRepository } from './repositories/fabric-master.repository';
import { LightSourceMasterRepository } from './repositories/light-source-master.repository';
import { RoleRepository } from './repositories/role.repository';
import { PermissionRepository } from './repositories/permission.repository';
import { RolePermissionRepository } from './repositories/role-permission.repository';
import { DashboardSavedSmartChartRepository } from './repositories/dashboard-saved-smart-chart.repository';
import { DashboardSavedSmartTableRepository } from './repositories/dashboard-saved-smart-table.repository';
import { DashboardChartRowLayoutRepository } from './repositories/dashboard-chart-row-layout.repository';
import { MlrRecipeHistoryRepository } from './repositories/mlr-recipe-history.repository';
import {BrandMasterController} from './controllers/brand-master.controller';
import {MlrMasterController} from './controllers/mlr-master.controller';
import {OrderController} from './controllers/order.controller';
import {ProcessStageMasterController} from './controllers/process-stage-master.controller';
import {ChemicalMasterController} from './controllers/chemical-master.controller';
import {DyeMasterController} from './controllers/dye-master.controller';
import {CustomerMasterController} from './controllers/customer-master.controller';
import {ChemicalUsageController} from './controllers/chemical-usage.controller';
import {FabricMasterController} from './controllers/fabric-master.controller';
import {LightSourceMasterController} from './controllers/light-source-master.controller';
import {RbacController} from './controllers/rbac.controller';
import {DashboardSavedSmartChartController} from './controllers/dashboard-saved-smart-chart.controller';
import {DashboardSavedSmartTableController} from './controllers/dashboard-saved-smart-table.controller';
import {DashboardChartRowLayoutController} from './controllers/dashboard-chart-row-layout.controller';
import {MlrRecipeHistoryController} from './controllers/mlr-recipe-history.controller';
import {SmartChartsArchiveDbController} from './controllers/smart-charts-archive-db.controller';
import {HealthService} from './services/health.service';
import {RateCalculatorQueueService} from './services/rate-calculator-queue.service';
import {QuotationQueueService} from './services/quotation-queue.service';
import {QuotationWorkflowService} from './services/quotation-workflow.service';
import {LabCardLockService} from './services/lab-card-lock.service';
import {DeliveryStatusService} from './services/delivery-status.service';
import {QuotationToOrderService} from './services/quotation-to-order.service';
import {LotInwardService} from './services/lot-inward.service';
import {BatchWorkflowService} from './services/batch-workflow.service';
import {DeliveryInvoiceService} from './services/delivery-invoice.service';
import {BatchProductionService} from './services/batch-production.service';
import {ReportsService} from './services/reports.service';
import dotenv from 'dotenv';
dotenv.config();


export {ApplicationConfig};

export class RateCalculatorApiApplication extends BootMixin(
  ServiceMixin(RepositoryMixin(RestApplication)),
) {
  constructor(options: ApplicationConfig = {}) {
    super(options);
  
    // Set up the custom sequence
    this.sequence(MySequence);

    this.dataSource(SfDataSource);
    this.repository(BrandMasterRepository);
    this.repository(MlrMasterRepository);
    this.repository(OrderRepository);
    this.repository(ProcessStageMasterRepository);
    this.repository(ChemicalMasterRepository);
    this.repository(DyeMasterRepository);
    this.repository(CustomerMasterRepository);
    this.repository(ChemicalUsageRepository);
    this.repository(ColorMasterRepository);
    this.repository(FabricMasterRepository);
    this.repository(LightSourceMasterRepository);
    this.repository(RoleRepository);
    this.repository(PermissionRepository);
    this.repository(RolePermissionRepository);
    this.repository(DashboardSavedSmartChartRepository);
    this.repository(DashboardSavedSmartTableRepository);
    this.repository(DashboardChartRowLayoutRepository);
    this.repository(MlrRecipeHistoryRepository);

    this.controller(BrandMasterController);
    this.controller(MlrMasterController);
    this.controller(OrderController);
    this.controller(ProcessStageMasterController);
    this.controller(ChemicalMasterController);
    this.controller(DyeMasterController);
    this.controller(CustomerMasterController);
    this.controller(ChemicalUsageController);
    this.controller(FabricMasterController);
    this.controller(LightSourceMasterController);
    this.controller(RbacController);
    this.controller(DashboardSavedSmartChartController);
    this.controller(DashboardSavedSmartTableController);
    this.controller(DashboardChartRowLayoutController);
    this.controller(MlrRecipeHistoryController);
    this.controller(SmartChartsArchiveDbController);

    // Set up default home page
    this.static('/', path.join(__dirname, '../public'));

    // Customize @loopback/rest-explorer configuration here
    this.configure(RestExplorerBindings.COMPONENT).to({
      path: '/explorer',
    });
    this.component(RestExplorerComponent);

    // Bind the RateCalculatorService
    this.service(RateCalculatorService);

    // Bind the HealthService
    this.service(HealthService);

    this.service(RateCalculatorQueueService);
    this.service(QuotationQueueService);
    this.service(QuotationWorkflowService);
    this.service(LabCardLockService);
    this.service(DeliveryStatusService);
    this.service(QuotationToOrderService);
    this.service(LotInwardService);
    this.service(BatchWorkflowService);
    this.service(DeliveryInvoiceService);
    this.service(BatchProductionService);
    this.service(ReportsService);


 
    // ------ Authenticaton Setup ------
    this.component(AuthenticationComponent);
    // Mount jwt component
    this.component(JWTAuthenticationComponent);
    // Bind token secret
    this.bind(TokenServiceBindings.TOKEN_SECRET).to('super_secret_jwt_key_for_rate_calculator');
    this.bind(TokenServiceBindings.TOKEN_EXPIRES_IN).to('216000');
    // Bind custom user service
    this.bind(UserServiceBindings.USER_SERVICE).toClass(CustomUserService as any);
    // ---------------------------------

    this.projectRoot = __dirname;
    // Customize @loopback/boot Booter Conventions here
    // Use .js extensions so boot discovers compiled artifacts under dist/ (Docker/production).
    this.bootOptions = {
      controllers: {
        dirs: ['controllers'],
        extensions: ['.controller.js'],
        nested: true,
      },
      repositories: {
        dirs: ['repositories'],
        extensions: ['.repository.js'],
        nested: true,
      },
      models: {
        dirs: ['models'],
        extensions: ['.model.js'],
        nested: true,
      },
      datasources: {
        dirs: ['datasources'],
        extensions: ['.datasource.js'],
        nested: true,
      },
    };
  }
}
