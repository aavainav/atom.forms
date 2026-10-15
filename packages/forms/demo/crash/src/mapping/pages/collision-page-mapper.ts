import { FieldMapper, FormValues, ReadOnlyFields } from "@forms/core";

import { CollisionPageModel } from "../../models/collision-page/collision-page";
import { IDemoCrashCollisionData } from "../demo-crash-data";

/** Maps the collision page to and from the report's collision values. */
export class CollisionPageMapper extends FieldMapper {
    public extract(page: CollisionPageModel): IDemoCrashCollisionData {
        const collision = page.getCollisionSection();
        const conditions = page.getConditionsSection();
        const officer = page.getOfficerSection();
        const data: FormValues<IDemoCrashCollisionData> = {};

        this.read(data, "headerReportNumber", page.getHeaderSection().getReportNumber());
        this.read(data, "collisionCity", collision.getCity());
        this.read(data, "collisionDate", collision.getDate());
        this.read(data, "collisionLocation", collision.getLocation());
        this.read(data, "collisionTime", collision.getTime());
        this.read(data, "conditionsLight", conditions.getLight());
        this.read(data, "conditionsWeather", conditions.getWeather());
        this.read(data, "officerBadgeNumber", officer.getBadgeNumber());
        this.read(data, "officerName", officer.getOfficerName());

        return data;
    }

    public populate(page: CollisionPageModel, data: IDemoCrashCollisionData, readOnlyFields?: ReadOnlyFields<IDemoCrashCollisionData>): CollisionPageModel {
        const header = page.getHeaderSection();
        const collision = page.getCollisionSection();
        const conditions = page.getConditionsSection();
        const officer = page.getOfficerSection();

        let updatedCollision = this.write(collision, collision.city, data, "collisionCity", readOnlyFields);
        updatedCollision = this.write(updatedCollision, collision.date, data, "collisionDate", readOnlyFields);
        updatedCollision = this.write(updatedCollision, collision.location, data, "collisionLocation", readOnlyFields);
        updatedCollision = this.write(updatedCollision, collision.time, data, "collisionTime", readOnlyFields);

        const updatedConditions = this.write(this.write(conditions, conditions.light, data, "conditionsLight", readOnlyFields), conditions.weather, data, "conditionsWeather", readOnlyFields);
        const updatedOfficer = this.write(this.write(officer, officer.badgeNumber, data, "officerBadgeNumber", readOnlyFields), officer.officerName, data, "officerName", readOnlyFields);

        return page
            .set(page.headerSection, this.write(header, header.reportNumber, data, "headerReportNumber", readOnlyFields))
            .set(page.collisionSection, updatedCollision)
            .set(page.conditionsSection, updatedConditions)
            .set(page.officerSection, updatedOfficer);
    }
}
