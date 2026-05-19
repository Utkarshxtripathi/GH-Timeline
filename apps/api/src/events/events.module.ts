import { Module } from "@nestjs/common";

import { DatabaseModule } from "../database/database.module";
import { EventPersistenceService } from "./event-persistence.service";

@Module({
  imports: [DatabaseModule],
  providers: [EventPersistenceService],
  exports: [EventPersistenceService],
})
export class EventsModule {}
