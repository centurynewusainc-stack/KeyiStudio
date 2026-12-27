import 'lib/liuyao_engine.dart';

void main() {
  final instant = CastMetadata(
    instantUtc: DateTime.parse('2025-06-18T02:30:00Z'),
    localWallTime: '2025-06-18T10:30:00',
    utcOffsetMinutes: 480,
    timezonePolicy: 'client_fixed_offset_v1',
  );
  const engine = LiuyaoEngine();
  final results = <String>{};
  for (var id = 0; id < 4096; id++) {
    final totals = List.generate(6, (i) => 6 + ((id >> (i * 2)) & 3));
    final calc = engine.calculateFromTotals(
      totals: totals,
      castMetadata: instant,
      topic: LiuyaoTopic.general,
    );
    final f = calc.facts;
    if (f.lines.length != 6 ||
        f.lines.where((x) => x.isWorld).length != 1 ||
        f.lines.where((x) => x.isResponse).length != 1 ||
        f.movingLines.length != totals.where((v) => v == 6 || v == 9).length ||
        !LiuyaoEngine.hexagramNames.contains(f.changedHexagram) ||
        !LiuyaoEngine.hexagramNames.contains(f.interHexagram)) {
      throw StateError('Invalid result for vector $id');
    }
    for (final t in LiuyaoTopic.values) {
      final e = engine.projectEvidence(f, t);
      if (e.godChain[e.selectedFactKey] == null || e.timingEvidence.isEmpty) {
        throw StateError('Evidence missing for $id, $t');
      }
    }
    results.add(f.mainHexagram);
  }
  if (results.length != 64) throw StateError('Incomplete hexagram coverage');
  print('4096 vectors / 64 primary hexagrams / 16384 topic checks passed');
}
