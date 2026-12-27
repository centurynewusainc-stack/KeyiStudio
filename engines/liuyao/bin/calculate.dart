import 'dart:convert';
import 'dart:io';

import '../lib/liuyao_engine.dart';

Future<void> main() async {
  try {
    final input = jsonDecode(await stdin.transform(utf8.decoder).join()) as Map;
    final t = DateTime.parse(input['at'] as String).toUtc();
    // Preserve the candidate's fixed-offset convention. No host timezone input.
    final wall = t.add(const Duration(hours: 8));
    final time = CastMetadata(
      instantUtc: t,
      localWallTime: wall.toIso8601String().split('.').first,
      utcOffsetMinutes: 480,
      timezonePolicy: 'client_fixed_offset_v1',
    );
    final topic = LiuyaoTopic.parse(input['topic'] as String);
    final totals = List<int>.from(input['throws'] as List);
    const engine = LiuyaoEngine();
    final LiuyaoCalculation cast;
    if (input['coins'] != null) {
      final coins = input['coins'] as List;
      if (coins.length != 6 || totals.length != 6) throw FormatException();
      final sequence = <CoinThrow>[];
      for (var i = 0; i < 6; i++) {
        final line = CoinThrow(
          position: i + 1,
          coins: List<int>.from(coins[i] as List),
        );
        if (line.total != totals[i]) throw FormatException();
        sequence.add(line);
      }
      cast = engine.calculate(
        throws: sequence,
        castMetadata: time,
        topic: topic,
      );
    } else {
      cast = engine.calculateFromTotals(
        totals: totals,
        castMetadata: time,
        topic: topic,
      );
    }
    stdout.writeln(
      jsonEncode({
        'facts': cast.facts.toJson(),
        'evidence': cast.evidence.toJson(),
        'factsHash': cast.facts.factsHash,
        'evidenceHash': cast.evidence.evidenceHash,
      }),
    );
  } catch (_) {
    stderr.writeln('六爻输入无效，未保存本次计算。');
    exitCode = 65;
  }
}
