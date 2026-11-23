"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SampleRequestsModule = void 0;
const common_1 = require("@nestjs/common");
const database_module_1 = require("../database/database.module");
const auth_module_1 = require("../auth/auth.module");
const sample_requests_service_1 = require("./sample-requests.service");
const sample_requests_controller_1 = require("./sample-requests.controller");
const admin_sample_requests_controller_1 = require("./admin-sample-requests.controller");
let SampleRequestsModule = class SampleRequestsModule {
};
exports.SampleRequestsModule = SampleRequestsModule;
exports.SampleRequestsModule = SampleRequestsModule = __decorate([
    (0, common_1.Module)({
        imports: [database_module_1.DatabaseModule, auth_module_1.AuthModule],
        controllers: [
            sample_requests_controller_1.SampleRequestsController,
            sample_requests_controller_1.EnquiriesCompatibilityController,
            admin_sample_requests_controller_1.AdminSampleRequestsController,
        ],
        providers: [sample_requests_service_1.SampleRequestsService],
        exports: [sample_requests_service_1.SampleRequestsService],
    })
], SampleRequestsModule);
//# sourceMappingURL=sample-requests.module.js.map