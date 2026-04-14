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

import {HealthService} from './services/health.service';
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
