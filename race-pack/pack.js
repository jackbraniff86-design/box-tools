/* Box Race Pack engine: what fuel to pack for each leg, and the kit list.
   Uses BoxFuel (carb targets) and BoxSweat (fluid and sodium) so all three tools agree.
   "Convention" = Box's working setting where research gives no single number. */
(function (root) {
  'use strict';

  // Pack one leg. Carbs come from drink mix first, then gels. Sodium from drink mix, then capsules.
  // o: { hours, carbsPerHour, mlPerHour, naPerHour, gel, mixCarbs, mixNa, mixMl, cap, spare }
  function packLeg(o) {
    var carbs = o.carbsPerHour * o.hours;
    var ml = o.mlPerHour * o.hours;
    var servings = o.mixCarbs > 0 && o.mixMl > 0 ? Math.round(ml / o.mixMl * 2) / 2 : 0; // halves
    var fromMix = servings * o.mixCarbs;
    var gels = o.gel > 0 ? Math.max(0, Math.ceil((carbs - fromMix) / o.gel - 0.15)) : 0; // 0.15: don't add a gel for a few grams (convention)
    var na = o.naPerHour * o.hours - servings * (o.mixNa || 0);
    var caps = o.cap > 0 ? Math.max(0, Math.round(na / o.cap)) : 0;
    return {
      carbs: Math.round(carbs), servings: servings, gels: gels,
      spare: gels > 0 || carbs > 0 ? (o.spare ? 1 : 0) : 0, // one spare per leg (convention)
      caps: caps
    };
  }

  // Kit lists. Each item: [id, label, note]. "must" items are usual mandatory kit on UK trail races.
  var KIT = {
    all: [
      ['bib', 'Race number and pins or belt', ''],
      ['chip', 'Timing chip', 'If it is not on the number'],
      ['shoes', 'Race shoes', 'Worn in, not new'],
      ['socks', 'Race socks', ''],
      ['watch', 'Watch, charged', 'Course loaded if it navigates'],
      ['phone', 'Phone, charged', ''],
      ['lube', 'Anti-chafe', 'Feet, thighs, under straps'],
      ['card', 'Card or some cash', '']
    ],
    road: [
      ['belt', 'Gel belt or shorts with pockets', ''],
      ['throw', 'Throwaway top or bin bag', 'For the start pen'],
      ['tape', 'Plasters or nipple tape', '']
    ],
    trail: [
      ['vest', 'Running vest or pack', ''],
      ['flasks', 'Soft flasks or bottles', ''],
      ['jacket', 'Waterproof jacket, taped seams, hood', '', true],
      ['trousers', 'Waterproof trousers', 'Often mandatory on mountain races', true],
      ['base', 'Long-sleeve base layer', '', true],
      ['hat', 'Hat and gloves', '', true],
      ['blanket', 'Foil survival blanket', '', true],
      ['whistle', 'Whistle', 'Many vests have one built in', true],
      ['firstaid', 'First aid: bandage and plasters', '', true],
      ['map', 'Map or route on watch or phone', 'Check whether paper is required', true],
      ['cup', 'Reusable cup', 'Many races have no cups', true],
      ['poles', 'Poles', 'Optional. Check they are allowed']
    ],
    hyrox: [
      ['gloves', 'Gloves', 'If you use them on the sled'],
      ['chalk', 'Grip or liquid chalk', 'Check it is allowed'],
      ['towel', 'Small towel', ''],
      ['bottle', 'Water bottle', 'For before and after'],
      ['warm', 'Warm-up top', '']
    ],
    dark: [
      ['torch', 'Head torch', 'When running into the night', true],
      ['batt', 'Spare batteries or a power bank', '', true],
      ['light', 'Rear red light', 'If there is road crossing']
    ],
    hot: [
      ['sun', 'Sun cream', ''],
      ['cap', 'Cap and sunglasses', ''],
      ['buff', 'Buff', 'Fill with ice at aid stations']
    ],
    cold: [
      ['mid', 'Extra warm layer', ''],
      ['mitts', 'Waterproof mitts', ''],
      ['warmers', 'Hand warmers', '']
    ],
    drop: [
      ['dsocks', 'Spare socks', ''],
      ['dtop', 'Dry top', ''],
      ['dlube', 'More anti-chafe', ''],
      ['dfood', 'Real food you like', 'Something savoury']
    ],
    after: [
      ['clothes', 'Dry clothes and warm top', ''],
      ['shoes2', 'Sliders or spare shoes', ''],
      ['rec', 'Recovery drink or snack', 'Carbs and protein soon after']
    ]
  };

  function kitFor(type, opts) {
    var groups = [['Every race', KIT.all]];
    if (type === 'trail') groups.push(['Trail', KIT.trail]);
    if (type === 'road') groups.push(['Road', KIT.road]);
    if (type === 'hyrox') groups.push(['HYROX', KIT.hyrox]);
    if (opts.dark) groups.push(['Running in the dark', KIT.dark]);
    if (opts.weather === 'warm' || opts.weather === 'hot') groups.push(['Heat', KIT.hot]);
    if (opts.weather === 'cool') groups.push(['Cold and wet', KIT.cold]);
    if (opts.drop) groups.push(['Drop bag', KIT.drop]);
    groups.push(['After the finish', KIT.after]);
    return groups;
  }

  var api = { packLeg: packLeg, KIT: KIT, kitFor: kitFor };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BoxPack = api;
})(this);
