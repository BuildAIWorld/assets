# Vehicles

[sail.ts](sail.ts) draws navigation sailboats and defines their routes and bobbing. The client animates them without recording player positions or changing travel fees.

[Parent guide](../README.md) · [Contributor instructions](../../AGENTS.md)

The hull carries a separate gunwale, convex triangular sails and a pennant. Both motion helpers update pitch and roll from elapsed seconds.

The waterline follows the hull taper. Each panel bends through two intermediate sections before meeting its sail head. The boat transform supplies all motion in both open water and the harbour.
