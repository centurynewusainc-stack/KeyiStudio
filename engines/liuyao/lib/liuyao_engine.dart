import 'dart:convert';
import 'dart:math' as math;

import 'package:crypto/crypto.dart';

/// Clean-room Dart translation of the bounded Liuyao tables used by
/// mingyu-core 0.1.26, with an explicitly separate solar-longitude calendar
/// boundary. See THIRD_PARTY_NOTICES.md and the provenance manifest.
/// This module contains no generated prose and has no runtime Mingyu/Node link.
abstract final class LiuyaoVersions {
  static const engineId = 'keyi.liuyao.jingfang';
  static const engineVersion = '1.2.0';
  static const rulesetVersion =
      'keyi-mingyu-0.1.26-bounded-v3-hidden-spirit-solar-longitude';
  static const algorithmVariant = 'jingfang-eight-palace-three-coins';
  static const inputSchemaVersion = 'keyi.liuyao.input.v1';
  static const resultSchemaVersion = 'keyi.liuyao.facts.v2';
  static const evidenceSchemaVersion = 'keyi.liuyao.evidence.v2';
  static const selectionPolicyVersion =
      'visible-changing-then-visible-order-then-hidden-order.v1';
  static const classicalSourceSetVersion = 'provisional-rules-v1';

  static const legacyEngineVersion = '1.1.0';
  static const legacyRulesetVersion =
      'keyi-mingyu-0.1.26-bounded-v2-solar-longitude';
  static const legacyResultSchemaVersion = 'keyi.liuyao.facts.v1';
  static const legacyEvidenceSchemaVersion = 'keyi.liuyao.evidence.v1';
  static const legacySelectionPolicyVersion =
      'visible-changing-then-visible-order.v1';
}

enum LiuyaoTopic {
  relationship('ganqing', '关系感情', '世爻与应爻'),
  career('shiye', '事业工作', '官鬼'),
  wealth('caifu', '财务交易', '妻财'),
  general('general', '其他具体事项', '世爻');

  const LiuyaoTopic(this.wireName, this.label, this.primaryRelative);
  final String wireName;
  final String label;
  final String primaryRelative;

  static LiuyaoTopic parse(String value) => values.firstWhere(
    (item) => item.wireName == value,
    orElse: () => throw FormatException('Unknown Liuyao topic: $value'),
  );

  static List<LiuyaoTopic> suggestions(String question) {
    final matches = <LiuyaoTopic>[];
    if (_containsAny(question, const [
      '关系',
      '感情',
      '伴侣',
      '对象',
      '婚',
      '复合',
      '分手',
      '回复',
      '拒绝',
      '沟通',
    ])) {
      matches.add(relationship);
    }
    if (_containsAny(question, const [
      '工作',
      '事业',
      '职业',
      '岗位',
      '项目',
      '合作',
      '升职',
      '创业',
      '面试',
    ])) {
      matches.add(career);
    }
    if (_containsAny(question, const [
      '钱',
      '财',
      '收入',
      '交易',
      '报价',
      '买卖',
      '回款',
      '投资',
    ])) {
      matches.add(wealth);
    }
    return matches;
  }
}

bool _containsAny(String text, List<String> values) =>
    values.any(text.contains);

final class CoinThrow {
  CoinThrow({required List<int> coins, required this.position})
    : coins = List<int>.unmodifiable(coins) {
    if (position < 1 || position > 6) {
      throw const FormatException('Coin throw position must be 1 through 6.');
    }
    if (coins.length != 3 || coins.any((coin) => coin != 2 && coin != 3)) {
      throw const FormatException('Each throw must contain three 2/3 values.');
    }
  }

  final int position;
  final List<int> coins;
  int get total => coins.fold(0, (sum, value) => sum + value);
  bool get isChanging => total == 6 || total == 9;
  bool get isYang => total == 7 || total == 9;
  String get type => switch (total) {
    6 => '老阴',
    7 => '少阳',
    8 => '少阴',
    9 => '老阳',
    _ => throw const FormatException('Invalid coin total.'),
  };

  Map<String, Object?> toJson() => {
    'position': position,
    'coins': coins,
    'total': total,
    'type': type,
  };

  factory CoinThrow.fromJson(Object? value) {
    final map = _object(value, 'coinThrow');
    _requireKeys(map, const {'position', 'coins', 'total', 'type'});
    final position = map['position'];
    final coins = map['coins'];
    final declaredTotal = map['total'];
    if (position is! int || coins is! List || declaredTotal is! int) {
      throw const FormatException('Invalid coin throw.');
    }
    final result = CoinThrow(
      position: position,
      coins: coins
          .map((value) {
            if (value is! int) {
              throw const FormatException('Invalid coin value.');
            }
            return value;
          })
          .toList(growable: false),
    );
    if (declaredTotal != result.total || map['type'] != result.type) {
      throw const FormatException('Coin values and total disagree.');
    }
    return result;
  }
}

final class CastMetadata {
  const CastMetadata({
    required this.instantUtc,
    required this.localWallTime,
    required this.utcOffsetMinutes,
    required this.timezonePolicy,
  });

  final DateTime instantUtc;
  final String localWallTime;
  final int utcOffsetMinutes;
  final String timezonePolicy;

  Map<String, Object?> toJson() => {
    'instant': instantUtc.toUtc().toIso8601String(),
    'localWallTime': localWallTime,
    'utcOffsetMinutes': utcOffsetMinutes,
    'timezonePolicy': timezonePolicy,
  };

  factory CastMetadata.fromJson(Object? value) {
    final map = _object(value, 'castMetadata');
    _requireKeys(map, const {
      'instant',
      'localWallTime',
      'utcOffsetMinutes',
      'timezonePolicy',
    });
    final offset = map['utcOffsetMinutes'];
    if (offset is! int || offset < -840 || offset > 840) {
      throw const FormatException('Invalid UTC offset.');
    }
    final policy = map['timezonePolicy'];
    final localWallTime = map['localWallTime'];
    final instant = map['instant'];
    if (policy != 'client_fixed_offset_v1' ||
        localWallTime is! String ||
        instant is! String) {
      throw const FormatException('Invalid cast time metadata.');
    }
    return CastMetadata(
      instantUtc: DateTime.parse(instant).toUtc(),
      localWallTime: localWallTime,
      utcOffsetMinutes: offset,
      timezonePolicy: policy as String,
    );
  }
}

final class LiuyaoLineFact {
  const LiuyaoLineFact({
    required this.position,
    required this.rawValue,
    required this.type,
    required this.sixGod,
    required this.sixRelative,
    required this.branch,
    required this.element,
    required this.isWorld,
    required this.isResponse,
    required this.isVoid,
    required this.seasonState,
    required this.isDayBreak,
    required this.isMonthBreak,
    required this.isHiddenMove,
    required this.changedBranch,
    required this.changedElement,
    required this.changedRelative,
    required this.changeRelations,
  });

  final int position;
  final int rawValue;
  final String type;
  final String sixGod;
  final String sixRelative;
  final String branch;
  final String element;
  final bool isWorld;
  final bool isResponse;
  final bool isVoid;
  final String seasonState;
  final bool isDayBreak;
  final bool isMonthBreak;
  final bool isHiddenMove;
  final String? changedBranch;
  final String? changedElement;
  final String? changedRelative;
  final List<String> changeRelations;
  bool get isChanging => rawValue == 6 || rawValue == 9;

  String get factKey => 'line.$position';

  Map<String, Object?> toJson() => {
    'factKey': factKey,
    'position': position,
    'rawValue': rawValue,
    'type': type,
    'sixGod': sixGod,
    'sixRelative': sixRelative,
    'branch': branch,
    'element': element,
    'isWorld': isWorld,
    'isResponse': isResponse,
    'isChanging': isChanging,
    'isVoid': isVoid,
    'seasonState': seasonState,
    'isDayBreak': isDayBreak,
    'isMonthBreak': isMonthBreak,
    'isHiddenMove': isHiddenMove,
    'changedBranch': changedBranch,
    'changedElement': changedElement,
    'changedRelative': changedRelative,
    'changeRelations': changeRelations,
  };

  factory LiuyaoLineFact.fromJson(Object? value) {
    final map = _object(value, 'lineFact');
    _requireKeys(map, const {
      'factKey',
      'position',
      'rawValue',
      'type',
      'sixGod',
      'sixRelative',
      'branch',
      'element',
      'isWorld',
      'isResponse',
      'isChanging',
      'isVoid',
      'seasonState',
      'isDayBreak',
      'isMonthBreak',
      'isHiddenMove',
      'changedBranch',
      'changedElement',
      'changedRelative',
      'changeRelations',
    });
    T required<T>(String key) {
      final raw = map[key];
      if (raw is! T) throw FormatException('Invalid line fact $key.');
      return raw;
    }

    String? optionalText(String key) {
      final raw = map[key];
      if (raw == null) return null;
      if (raw is! String) throw FormatException('Invalid line fact $key.');
      return raw;
    }

    final position = required<int>('position');
    final rawValue = required<int>('rawValue');
    final result = LiuyaoLineFact(
      position: position,
      rawValue: rawValue,
      type: required<String>('type'),
      sixGod: required<String>('sixGod'),
      sixRelative: required<String>('sixRelative'),
      branch: required<String>('branch'),
      element: required<String>('element'),
      isWorld: required<bool>('isWorld'),
      isResponse: required<bool>('isResponse'),
      isVoid: required<bool>('isVoid'),
      seasonState: required<String>('seasonState'),
      isDayBreak: required<bool>('isDayBreak'),
      isMonthBreak: required<bool>('isMonthBreak'),
      isHiddenMove: required<bool>('isHiddenMove'),
      changedBranch: optionalText('changedBranch'),
      changedElement: optionalText('changedElement'),
      changedRelative: optionalText('changedRelative'),
      changeRelations: (required<List>('changeRelations'))
          .map((item) => item as String)
          .toList(growable: false),
    );
    if (map['factKey'] != result.factKey ||
        map['isChanging'] != result.isChanging ||
        !const {6, 7, 8, 9}.contains(rawValue)) {
      throw const FormatException('Inconsistent line fact.');
    }
    return result;
  }
}

final class LiuyaoHiddenSpirit {
  const LiuyaoHiddenSpirit({
    required this.position,
    required this.sourcePalace,
    required this.sourceHexagram,
    required this.sourceLinePosition,
    required this.sixRelative,
    required this.branch,
    required this.element,
    required this.isVoid,
    required this.coveringLinePosition,
    required this.coveringSixRelative,
    required this.coveringBranch,
    required this.coveringElement,
  });

  final int position;
  final String sourcePalace;
  final String sourceHexagram;
  final int sourceLinePosition;
  final String sixRelative;
  final String branch;
  final String element;
  final bool isVoid;
  final int coveringLinePosition;
  final String coveringSixRelative;
  final String coveringBranch;
  final String coveringElement;

  String get factKey => 'hidden.$position.$sixRelative';

  Map<String, Object?> toJson() => {
    'factKey': factKey,
    'position': position,
    'sourcePalace': sourcePalace,
    'sourceHexagram': sourceHexagram,
    'sourceLinePosition': sourceLinePosition,
    'sixRelative': sixRelative,
    'branch': branch,
    'element': element,
    'isVoid': isVoid,
    'coveringLine': {
      'position': coveringLinePosition,
      'sixRelative': coveringSixRelative,
      'branch': coveringBranch,
      'element': coveringElement,
    },
  };

  factory LiuyaoHiddenSpirit.fromJson(Object? value) {
    final map = _object(value, 'hiddenSpirit');
    _requireKeys(map, const {
      'factKey',
      'position',
      'sourcePalace',
      'sourceHexagram',
      'sourceLinePosition',
      'sixRelative',
      'branch',
      'element',
      'isVoid',
      'coveringLine',
    });
    final covering = _object(map['coveringLine'], 'coveringLine');
    _requireKeys(covering, const {
      'position',
      'sixRelative',
      'branch',
      'element',
    });
    T required<T>(Map<String, dynamic> source, String key) {
      final raw = source[key];
      if (raw is! T) throw FormatException('Invalid hidden spirit $key.');
      return raw;
    }

    final result = LiuyaoHiddenSpirit(
      position: required<int>(map, 'position'),
      sourcePalace: required<String>(map, 'sourcePalace'),
      sourceHexagram: required<String>(map, 'sourceHexagram'),
      sourceLinePosition: required<int>(map, 'sourceLinePosition'),
      sixRelative: required<String>(map, 'sixRelative'),
      branch: required<String>(map, 'branch'),
      element: required<String>(map, 'element'),
      isVoid: required<bool>(map, 'isVoid'),
      coveringLinePosition: required<int>(covering, 'position'),
      coveringSixRelative: required<String>(covering, 'sixRelative'),
      coveringBranch: required<String>(covering, 'branch'),
      coveringElement: required<String>(covering, 'element'),
    );
    if (result.position < 1 ||
        result.position > 6 ||
        result.sourceLinePosition != result.position ||
        result.coveringLinePosition != result.position ||
        map['factKey'] != result.factKey) {
      throw const FormatException('Inconsistent hidden spirit.');
    }
    return result;
  }
}

final class LiuyaoFacts {
  LiuyaoFacts({
    required this.castMetadata,
    required this.mainHexagram,
    required this.changedHexagram,
    required this.interHexagram,
    required this.palace,
    required this.palaceStage,
    required this.movingLines,
    required this.voidBranches,
    required this.monthBranch,
    required this.dayGanzhi,
    required List<LiuyaoLineFact> lines,
    List<LiuyaoHiddenSpirit> hiddenSpirits = const [],
    this.engineVersion = LiuyaoVersions.engineVersion,
    this.rulesetVersion = LiuyaoVersions.rulesetVersion,
    this.resultSchemaVersion = LiuyaoVersions.resultSchemaVersion,
  }) : lines = List<LiuyaoLineFact>.unmodifiable(lines),
       hiddenSpirits = List<LiuyaoHiddenSpirit>.unmodifiable(hiddenSpirits) {
    if (lines.length != 6 ||
        lines.indexed.any((entry) => entry.$2.position != entry.$1 + 1)) {
      throw const FormatException('Facts must contain ordered six lines.');
    }
  }

  final CastMetadata castMetadata;
  final String mainHexagram;
  final String changedHexagram;
  final String interHexagram;
  final String palace;
  final String palaceStage;
  final List<int> movingLines;
  final List<String> voidBranches;
  final String monthBranch;
  final String dayGanzhi;
  final List<LiuyaoLineFact> lines;
  final List<LiuyaoHiddenSpirit> hiddenSpirits;
  final String engineVersion;
  final String rulesetVersion;
  final String resultSchemaVersion;

  Map<String, Object?> toJson() => {
    'engineId': LiuyaoVersions.engineId,
    'engineVersion': engineVersion,
    'rulesetVersion': rulesetVersion,
    'algorithmVariant': LiuyaoVersions.algorithmVariant,
    'inputSchemaVersion': LiuyaoVersions.inputSchemaVersion,
    'resultSchemaVersion': resultSchemaVersion,
    'classicalSourceSetVersion': LiuyaoVersions.classicalSourceSetVersion,
    'castMetadata': castMetadata.toJson(),
    'mainHexagram': mainHexagram,
    'changedHexagram': changedHexagram,
    'interHexagram': interHexagram,
    'palace': palace,
    'palaceStage': palaceStage,
    'movingLines': movingLines,
    'voidBranches': voidBranches,
    'monthBranch': monthBranch,
    'dayGanzhi': dayGanzhi,
    'lines': lines.map((line) => line.toJson()).toList(growable: false),
    if (resultSchemaVersion == LiuyaoVersions.resultSchemaVersion)
      'hiddenSpirits': hiddenSpirits
          .map((spirit) => spirit.toJson())
          .toList(growable: false),
  };

  factory LiuyaoFacts.fromJson(Object? value) {
    final map = _object(value, 'facts');
    for (final entry in const {
      'engineId': LiuyaoVersions.engineId,
      'algorithmVariant': LiuyaoVersions.algorithmVariant,
      'inputSchemaVersion': LiuyaoVersions.inputSchemaVersion,
      'classicalSourceSetVersion': LiuyaoVersions.classicalSourceSetVersion,
    }.entries) {
      if (map[entry.key] != entry.value) {
        throw FormatException('Unsupported facts version: ${entry.key}.');
      }
    }
    final engineVersion = map['engineVersion'];
    final rulesetVersion = map['rulesetVersion'];
    final resultSchemaVersion = map['resultSchemaVersion'];
    final isCurrent =
        engineVersion == LiuyaoVersions.engineVersion &&
        rulesetVersion == LiuyaoVersions.rulesetVersion &&
        resultSchemaVersion == LiuyaoVersions.resultSchemaVersion;
    final isLegacy =
        engineVersion == LiuyaoVersions.legacyEngineVersion &&
        rulesetVersion == LiuyaoVersions.legacyRulesetVersion &&
        resultSchemaVersion == LiuyaoVersions.legacyResultSchemaVersion;
    if (!isCurrent && !isLegacy) {
      throw const FormatException('Unsupported facts version tuple.');
    }
    _requireKeys(map, {
      'engineId',
      'engineVersion',
      'rulesetVersion',
      'algorithmVariant',
      'inputSchemaVersion',
      'resultSchemaVersion',
      'classicalSourceSetVersion',
      'castMetadata',
      'mainHexagram',
      'changedHexagram',
      'interHexagram',
      'palace',
      'palaceStage',
      'movingLines',
      'voidBranches',
      'monthBranch',
      'dayGanzhi',
      'lines',
      if (isCurrent) 'hiddenSpirits',
    });
    final lines = map['lines'];
    if (lines is! List) throw const FormatException('Facts lines missing.');
    final hidden = map['hiddenSpirits'];
    if (isCurrent && hidden is! List) {
      throw const FormatException('Facts hidden spirits missing.');
    }
    return LiuyaoFacts(
      castMetadata: CastMetadata.fromJson(map['castMetadata']),
      mainHexagram: map['mainHexagram'] as String,
      changedHexagram: map['changedHexagram'] as String,
      interHexagram: map['interHexagram'] as String,
      palace: map['palace'] as String,
      palaceStage: map['palaceStage'] as String,
      movingLines: (map['movingLines'] as List).cast<int>(),
      voidBranches: (map['voidBranches'] as List).cast<String>(),
      monthBranch: map['monthBranch'] as String,
      dayGanzhi: map['dayGanzhi'] as String,
      lines: lines.map(LiuyaoLineFact.fromJson).toList(growable: false),
      hiddenSpirits: hidden is List
          ? hidden.map(LiuyaoHiddenSpirit.fromJson).toList(growable: false)
          : const [],
      engineVersion: engineVersion as String,
      rulesetVersion: rulesetVersion as String,
      resultSchemaVersion: resultSchemaVersion as String,
    );
  }

  String get factsHash =>
      sha256.convert(utf8.encode(_canonicalJson(toJson()))).toString();
}

final class LiuyaoEvidence {
  const LiuyaoEvidence({
    required this.topic,
    required this.selectedFactKey,
    required this.selectedLabel,
    required this.selectedRelative,
    required this.supportFactKeys,
    required this.counterFactKeys,
    required this.godChain,
    required this.timingEvidence,
    required this.limitations,
    required this.evidenceSchemaVersion,
    required this.selectionPolicyVersion,
  });

  final LiuyaoTopic topic;
  final String selectedFactKey;
  final String selectedLabel;
  final String selectedRelative;
  final List<String> supportFactKeys;
  final List<String> counterFactKeys;
  final Map<String, String> godChain;
  final List<String> timingEvidence;
  final List<String> limitations;
  final String evidenceSchemaVersion;
  final String selectionPolicyVersion;

  Set<String> get permittedFactKeys => {
    selectedFactKey,
    ...supportFactKeys,
    ...counterFactKeys,
    ...godChain.keys,
    for (var index = 0; index < timingEvidence.length; index++)
      'timing.${index + 1}',
  };

  Map<String, Object?> toJson() => {
    'evidenceSchemaVersion': evidenceSchemaVersion,
    'selectionPolicyVersion': selectionPolicyVersion,
    'topic': topic.wireName,
    'topicLabel': topic.label,
    'selectedFactKey': selectedFactKey,
    'selectedLabel': selectedLabel,
    'selectedRelative': selectedRelative,
    'supportFactKeys': supportFactKeys,
    'counterFactKeys': counterFactKeys,
    'godChain': godChain,
    'timingEvidence': timingEvidence,
    'limitations': limitations,
    'sourceState': 'provisional_versioned_rule_implementation',
  };

  String get evidenceHash =>
      sha256.convert(utf8.encode(_canonicalJson(toJson()))).toString();

  factory LiuyaoEvidence.fromJson(Object? value) {
    final map = _object(value, 'evidence');
    _requireKeys(
      map,
      const {
        'evidenceSchemaVersion',
        'selectionPolicyVersion',
        'topic',
        'topicLabel',
        'selectedFactKey',
        'selectedLabel',
        'selectedRelative',
        'supportFactKeys',
        'counterFactKeys',
        'godChain',
        'timingEvidence',
        'limitations',
        'sourceState',
      },
      required: const {
        'topic',
        'topicLabel',
        'selectedFactKey',
        'selectedLabel',
        'selectedRelative',
        'supportFactKeys',
        'counterFactKeys',
        'godChain',
        'timingEvidence',
        'limitations',
        'sourceState',
      },
    );
    final chain = _object(
      map['godChain'],
      'godChain',
    ).map((key, value) => MapEntry(key, value as String));
    final result = LiuyaoEvidence(
      evidenceSchemaVersion:
          (map['evidenceSchemaVersion'] as String?) ??
          LiuyaoVersions.legacyEvidenceSchemaVersion,
      selectionPolicyVersion:
          (map['selectionPolicyVersion'] as String?) ??
          LiuyaoVersions.legacySelectionPolicyVersion,
      topic: LiuyaoTopic.parse(map['topic'] as String),
      selectedFactKey: map['selectedFactKey'] as String,
      selectedLabel: map['selectedLabel'] as String,
      selectedRelative: map['selectedRelative'] as String,
      supportFactKeys: (map['supportFactKeys'] as List).cast<String>(),
      counterFactKeys: (map['counterFactKeys'] as List).cast<String>(),
      godChain: chain,
      timingEvidence: (map['timingEvidence'] as List).cast<String>(),
      limitations: (map['limitations'] as List).cast<String>(),
    );
    if (map['topicLabel'] != result.topic.label ||
        map['sourceState'] != 'provisional_versioned_rule_implementation') {
      throw const FormatException('Evidence derived fields are inconsistent.');
    }
    return result;
  }
}

final class LiuyaoCalculation {
  const LiuyaoCalculation({required this.facts, required this.evidence});
  final LiuyaoFacts facts;
  final LiuyaoEvidence evidence;
}

/// Explicit verifier registry for frozen engine tuples. Historical Cases are
/// only recoverable when their exact tuple has a deterministic normalizer.
abstract final class LiuyaoEngineRegistry {
  static LiuyaoCalculation recompute({
    required List<CoinThrow> throws,
    required CastMetadata castMetadata,
    required LiuyaoTopic topic,
    required LiuyaoFacts identity,
  }) {
    final isCurrent =
        identity.engineVersion == LiuyaoVersions.engineVersion &&
        identity.rulesetVersion == LiuyaoVersions.rulesetVersion &&
        identity.resultSchemaVersion == LiuyaoVersions.resultSchemaVersion;
    final isLegacy =
        identity.engineVersion == LiuyaoVersions.legacyEngineVersion &&
        identity.rulesetVersion == LiuyaoVersions.legacyRulesetVersion &&
        identity.resultSchemaVersion ==
            LiuyaoVersions.legacyResultSchemaVersion;
    if (!isCurrent && !isLegacy) {
      throw const FormatException('Unsupported Liuyao verifier tuple.');
    }
    final current = const LiuyaoEngine().calculate(
      throws: throws,
      castMetadata: castMetadata,
      topic: topic,
    );
    if (isCurrent) return current;
    final legacyFacts = LiuyaoFacts(
      castMetadata: current.facts.castMetadata,
      mainHexagram: current.facts.mainHexagram,
      changedHexagram: current.facts.changedHexagram,
      interHexagram: current.facts.interHexagram,
      palace: current.facts.palace,
      palaceStage: current.facts.palaceStage,
      movingLines: current.facts.movingLines,
      voidBranches: current.facts.voidBranches,
      monthBranch: current.facts.monthBranch,
      dayGanzhi: current.facts.dayGanzhi,
      lines: current.facts.lines,
      engineVersion: LiuyaoVersions.legacyEngineVersion,
      rulesetVersion: LiuyaoVersions.legacyRulesetVersion,
      resultSchemaVersion: LiuyaoVersions.legacyResultSchemaVersion,
    );
    return LiuyaoCalculation(
      facts: legacyFacts,
      evidence: const LiuyaoEngine().projectEvidence(legacyFacts, topic),
    );
  }
}

final class LiuyaoEngine {
  const LiuyaoEngine();

  static Set<String> get hexagramNames => Set.unmodifiable(_hexagrams.values);

  /// Compatibility entry used only for audited total vectors. Production casts
  /// always enter through [CoinThrow] so their exact three raw values survive.
  LiuyaoCalculation calculateFromTotals({
    required List<int> totals,
    required CastMetadata castMetadata,
    required LiuyaoTopic topic,
  }) {
    if (totals.length != 6 ||
        totals.any((value) => !const {6, 7, 8, 9}.contains(value))) {
      throw const FormatException(
        'Totals must contain six values from 6 to 9.',
      );
    }
    final throws = totals.indexed
        .map(
          (entry) => CoinThrow(
            position: entry.$1 + 1,
            coins: switch (entry.$2) {
              6 => const [2, 2, 2],
              7 => const [2, 2, 3],
              8 => const [2, 3, 3],
              9 => const [3, 3, 3],
              _ => throw StateError('Validated total became invalid.'),
            },
          ),
        )
        .toList(growable: false);
    return calculate(throws: throws, castMetadata: castMetadata, topic: topic);
  }

  LiuyaoCalculation calculate({
    required List<CoinThrow> throws,
    required CastMetadata castMetadata,
    required LiuyaoTopic topic,
  }) {
    _validateThrows(throws);
    final localTime = castMetadata.instantUtc.add(
      Duration(minutes: castMetadata.utcOffsetMinutes),
    );
    final mainBits = throws.map((item) => item.isYang).toList(growable: false);
    final changedBits = throws
        .map((item) => item.isChanging ? !item.isYang : item.isYang)
        .toList(growable: false);
    final interBits = [
      mainBits[1],
      mainBits[2],
      mainBits[3],
      mainBits[2],
      mainBits[3],
      mainBits[4],
    ];
    final main = _hexagram(mainBits);
    final changed = _hexagram(changedBits);
    final inter = _hexagram(interBits);
    final palaceEntry = _palaceFor(main);
    final palace = palaceEntry.$1;
    final stageIndex = palaceEntry.$2;
    final palaceStage = _palaceStages[stageIndex];
    final shi = _worldPositions[stageIndex];
    final ying = ((shi + 2) % 6) + 1;
    // 子初（当地 23:00）换日，与吸收来源的日柱边界保持一致。
    final dayClock = localTime.hour >= 23
        ? localTime.add(const Duration(days: 1))
        : localTime;
    final dayIndex = _sexagenaryDayIndex(dayClock);
    final dayGanzhi = '${_stems[dayIndex % 10]}${_branches[dayIndex % 12]}';
    final dayBranch = _branches[dayIndex % 12];
    final monthBranch = _monthBranch(castMetadata.instantUtc);
    final voids = _voidBranches(dayIndex);
    final gods = _sixGods(_stems[dayIndex % 10]);
    final mainBranches = _najia(mainBits);
    final changedBranches = _najia(changedBits);
    final palaceElement = _trigramElements[palace]!;
    final lines = <LiuyaoLineFact>[];
    for (var index = 0; index < 6; index++) {
      final item = throws[index];
      final branch = mainBranches[index];
      final element = _branchElements[branch]!;
      final changedBranch = item.isChanging ? changedBranches[index] : null;
      final changedElement = changedBranch == null
          ? null
          : _branchElements[changedBranch]!;
      final season = _seasonState(element, monthBranch);
      final dayBreak = _clash[branch] == dayBranch;
      final monthBreak = _clash[branch] == monthBranch;
      final hiddenMove =
          !item.isChanging && dayBreak && (season == '旺' || season == '相');
      lines.add(
        LiuyaoLineFact(
          position: index + 1,
          rawValue: item.total,
          type: item.type,
          sixGod: gods[index],
          sixRelative: _relative(palaceElement, element),
          branch: branch,
          element: element,
          isWorld: shi == index + 1,
          isResponse: ying == index + 1,
          isVoid: voids.contains(branch),
          seasonState: season,
          isDayBreak: dayBreak,
          isMonthBreak: monthBreak,
          isHiddenMove: hiddenMove,
          changedBranch: changedBranch,
          changedElement: changedElement,
          changedRelative: changedElement == null
              ? null
              : _relative(palaceElement, changedElement),
          changeRelations: changedElement == null
              ? const []
              : _changeRelations(
                  element,
                  changedElement,
                  branch,
                  changedBranch!,
                  voids.contains(changedBranch),
                ),
        ),
      );
    }
    final facts = LiuyaoFacts(
      castMetadata: castMetadata,
      mainHexagram: main,
      changedHexagram: changed,
      interHexagram: inter,
      palace: palace,
      palaceStage: palaceStage,
      movingLines: lines
          .where((line) => line.isChanging)
          .map((line) => line.position)
          .toList(),
      voidBranches: voids,
      monthBranch: monthBranch,
      dayGanzhi: dayGanzhi,
      lines: lines,
      hiddenSpirits: _hiddenSpirits(
        mainHexagram: main,
        palace: palace,
        palaceElement: palaceElement,
        lines: lines,
        voidBranches: voids,
      ),
    );
    return LiuyaoCalculation(facts: facts, evidence: _evidence(facts, topic));
  }

  LiuyaoEvidence projectEvidence(LiuyaoFacts facts, LiuyaoTopic topic) =>
      facts.rulesetVersion == LiuyaoVersions.legacyRulesetVersion
      ? _legacyEvidence(facts, topic)
      : _evidence(facts, topic);

  void _validateThrows(List<CoinThrow> throws) {
    if (throws.length != 6) {
      throw const FormatException('Exactly six throws are required.');
    }
    for (var index = 0; index < throws.length; index++) {
      if (throws[index].position != index + 1 ||
          !const {6, 7, 8, 9}.contains(throws[index].total)) {
        throw const FormatException('Throws must be ordered bottom to top.');
      }
    }
  }

  LiuyaoEvidence _evidence(LiuyaoFacts facts, LiuyaoTopic topic) {
    final visibleCandidates = switch (topic) {
      LiuyaoTopic.relationship =>
        facts.lines
            .where((line) => line.isWorld || line.isResponse)
            .toList(growable: false),
      LiuyaoTopic.career =>
        facts.lines
            .where((line) => line.sixRelative == '官鬼')
            .toList(growable: false),
      LiuyaoTopic.wealth =>
        facts.lines
            .where((line) => line.sixRelative == '妻财')
            .toList(growable: false),
      LiuyaoTopic.general =>
        facts.lines.where((line) => line.isWorld).toList(growable: false),
    };
    final hiddenCandidates = switch (topic) {
      LiuyaoTopic.career =>
        facts.hiddenSpirits
            .where((spirit) => spirit.sixRelative == '官鬼')
            .toList(growable: false),
      LiuyaoTopic.wealth =>
        facts.hiddenSpirits
            .where((spirit) => spirit.sixRelative == '妻财')
            .toList(growable: false),
      _ => const <LiuyaoHiddenSpirit>[],
    };
    if (visibleCandidates.isEmpty && hiddenCandidates.isEmpty) {
      final selectedKey = 'evidence.yongshen.unmatched.${topic.wireName}';
      return LiuyaoEvidence(
        evidenceSchemaVersion: LiuyaoVersions.evidenceSchemaVersion,
        selectionPolicyVersion: LiuyaoVersions.selectionPolicyVersion,
        topic: topic,
        selectedFactKey: selectedKey,
        selectedLabel: '本卦未见${topic.primaryRelative}',
        selectedRelative: '未匹配',
        supportFactKeys: [selectedKey],
        counterFactKeys: const ['evidence.counter.yongshen_unmatched'],
        godChain: {selectedKey: '本卦与伏神均未见${topic.primaryRelative}，不以世爻冒充用神。'},
        timingEvidence: const ['用神未匹配时不提供应期判断。'],
        limitations: const [
          '本卦与伏神均未匹配到问类用神，因此不作替代选取。',
          '盘面结构只提供传统方法角度，不等同于现实事件或确定结果。',
          '涉及时间的判断只保留复核条件，不换算唯一日期。',
        ],
      );
    }
    final selectedVisible = visibleCandidates.isEmpty
        ? null
        : visibleCandidates.firstWhere(
            (line) => line.isChanging,
            orElse: () => visibleCandidates.first,
          );
    final selectedHidden = selectedVisible == null
        ? hiddenCandidates.first
        : null;
    final selectedElement = selectedVisible?.element ?? selectedHidden!.element;
    final selectedPosition =
        selectedVisible?.position ?? selectedHidden!.position;
    final selectedRelative =
        selectedVisible?.sixRelative ?? selectedHidden!.sixRelative;
    final selectedKey = selectedVisible == null
        ? 'evidence.yongshen.hidden.$selectedPosition.$selectedRelative'
        : 'evidence.yongshen.$selectedPosition';
    final original = _elementGenerating(selectedElement);
    final adverse = _elementControlling(selectedElement);
    final enemy = _elementControlling(original);
    final support = <String>[
      selectedKey,
      if (selectedVisible?.isChanging == true) 'line.$selectedPosition.moving',
      if (selectedVisible != null &&
          (selectedVisible.seasonState == '旺' ||
              selectedVisible.seasonState == '相'))
        'line.$selectedPosition.season',
      if (selectedVisible?.isWorld == true) 'line.$selectedPosition.world',
      if (selectedVisible?.isResponse == true)
        'line.$selectedPosition.response',
      if (selectedHidden != null) selectedHidden.factKey,
    ];
    final counters = <String>[
      if (selectedVisible?.isVoid == true) 'line.$selectedPosition.void',
      if (selectedVisible?.isMonthBreak == true)
        'line.$selectedPosition.month_break',
      if (selectedVisible?.isDayBreak == true &&
          selectedVisible?.isHiddenMove == false)
        'line.$selectedPosition.day_break',
      if (selectedVisible != null &&
          const {'休', '囚', '死'}.contains(selectedVisible.seasonState))
        'line.$selectedPosition.season_limit',
      for (final relation
          in selectedVisible?.changeRelations ?? const <String>[])
        if (const {'回头克', '回头冲', '化空', '化退神'}.contains(relation))
          'line.$selectedPosition.change_limit.$relation',
      if (selectedHidden != null) 'hidden.$selectedPosition.covered',
      if (selectedHidden?.isVoid == true) 'hidden.$selectedPosition.void',
    ];
    if (counters.isEmpty) counters.add('evidence.counter.no_explicit_limit');
    final timing = <String>[
      if (selectedVisible?.isChanging == true)
        '用神所在第$selectedPosition爻发动，后续只观察对应条件是否落实。',
      if ((selectedVisible?.isVoid ?? selectedHidden?.isVoid) == true)
        '用神空亡，传统上只把出空或冲实作为复核条件，不换算唯一日期。',
      if (selectedVisible != null && !selectedVisible.isChanging)
        '用神未明动，先以现实进展复核，不从爻位推定天数。',
      if (selectedHidden != null) '用神伏于第$selectedPosition爻之下，先观察是否出现可复核的透出条件。',
    ];
    return LiuyaoEvidence(
      evidenceSchemaVersion: LiuyaoVersions.evidenceSchemaVersion,
      selectionPolicyVersion: LiuyaoVersions.selectionPolicyVersion,
      topic: topic,
      selectedFactKey: selectedKey,
      selectedLabel: topic == LiuyaoTopic.relationship
          ? (selectedVisible!.isWorld ? '关系我方主轴' : '关系对方主轴')
          : '${topic.label}用神${selectedHidden == null ? '' : '（伏神）'}',
      selectedRelative: selectedRelative,
      supportFactKeys: support,
      counterFactKeys: counters,
      godChain: {
        selectedKey: selectedHidden == null
            ? '${topic.label}以第$selectedPosition爻$selectedRelative$selectedElement为用神'
            : '${topic.label}以第$selectedPosition爻伏神$selectedRelative${selectedHidden.branch}$selectedElement为用神，飞神${selectedHidden.coveringSixRelative}${selectedHidden.coveringBranch}${selectedHidden.coveringElement}覆于其上',
        'evidence.yuanshen.$original': '原神：$original生$selectedElement',
        'evidence.jishen.$adverse': '忌神：$adverse克$selectedElement',
        'evidence.choushen.$enemy': '仇神：$enemy克$original',
      },
      timingEvidence: timing,
      limitations: const [
        '盘面结构只提供传统方法角度，不等同于现实事件或确定结果。',
        '涉及时间的判断只保留复核条件，不换算唯一日期。',
      ],
    );
  }

  LiuyaoEvidence _legacyEvidence(LiuyaoFacts facts, LiuyaoTopic topic) {
    final candidates = switch (topic) {
      LiuyaoTopic.relationship =>
        facts.lines
            .where((line) => line.isWorld || line.isResponse)
            .toList(growable: false),
      LiuyaoTopic.career =>
        facts.lines
            .where((line) => line.sixRelative == '官鬼')
            .toList(growable: false),
      LiuyaoTopic.wealth =>
        facts.lines
            .where((line) => line.sixRelative == '妻财')
            .toList(growable: false),
      LiuyaoTopic.general =>
        facts.lines.where((line) => line.isWorld).toList(growable: false),
    };
    if (candidates.isEmpty) {
      final selectedKey = 'evidence.yongshen.unmatched.${topic.wireName}';
      return LiuyaoEvidence(
        evidenceSchemaVersion: LiuyaoVersions.legacyEvidenceSchemaVersion,
        selectionPolicyVersion: LiuyaoVersions.legacySelectionPolicyVersion,
        topic: topic,
        selectedFactKey: selectedKey,
        selectedLabel: '本卦未见${topic.primaryRelative}',
        selectedRelative: '未匹配',
        supportFactKeys: [selectedKey],
        counterFactKeys: const ['evidence.counter.yongshen_unmatched'],
        godChain: {selectedKey: '本卦六爻未见${topic.primaryRelative}，V1 不以世爻冒充用神。'},
        timingEvidence: const ['用神未匹配时不提供应期判断。'],
        limitations: const [
          '本卦未匹配到问类用神；当前版本未吸收伏神闭包，不作替代选取。',
          '本实现为锁定版本的暂行规则实现，不声称唯一传统权威。',
          '盘面结构与规则证据不等同于现实事件、确定结果或成功概率。',
          '应期仅保留条件，不把爻位、地支或卦数换算为唯一日期。',
        ],
      );
    }
    final selected = candidates.firstWhere(
      (line) => line.isChanging,
      orElse: () => candidates.first,
    );
    final selectedElement = selected.element;
    final original = _elementGenerating(selectedElement);
    final adverse = _elementControlling(selectedElement);
    final enemy = _elementControlling(original);
    final support = <String>[
      'evidence.yongshen.${selected.position}',
      if (selected.isChanging) 'line.${selected.position}.moving',
      if (selected.seasonState == '旺' || selected.seasonState == '相')
        'line.${selected.position}.season',
      if (selected.isWorld) 'line.${selected.position}.world',
      if (selected.isResponse) 'line.${selected.position}.response',
    ];
    final counters = <String>[
      if (selected.isVoid) 'line.${selected.position}.void',
      if (selected.isMonthBreak) 'line.${selected.position}.month_break',
      if (selected.isDayBreak && !selected.isHiddenMove)
        'line.${selected.position}.day_break',
      if (const {'休', '囚', '死'}.contains(selected.seasonState))
        'line.${selected.position}.season_limit',
      for (final relation in selected.changeRelations)
        if (const {'回头克', '回头冲', '化空', '化退神'}.contains(relation))
          'line.${selected.position}.change_limit.$relation',
    ];
    if (counters.isEmpty) counters.add('evidence.counter.no_explicit_limit');
    return LiuyaoEvidence(
      evidenceSchemaVersion: LiuyaoVersions.legacyEvidenceSchemaVersion,
      selectionPolicyVersion: LiuyaoVersions.legacySelectionPolicyVersion,
      topic: topic,
      selectedFactKey: 'evidence.yongshen.${selected.position}',
      selectedLabel: topic == LiuyaoTopic.relationship
          ? (selected.isWorld ? '关系我方主轴' : '关系对方主轴')
          : '${topic.label}用神',
      selectedRelative: selected.sixRelative,
      supportFactKeys: support,
      counterFactKeys: counters,
      godChain: {
        'evidence.yuanshen.$original': '原神：$original生$selectedElement',
        'evidence.jishen.$adverse': '忌神：$adverse克$selectedElement',
        'evidence.choushen.$enemy': '仇神：$enemy克$original',
      },
      timingEvidence: [
        if (selected.isChanging) '用神所在第${selected.position}爻发动，后续只观察对应条件是否落实。',
        if (selected.isVoid) '用神空亡，传统上只把出空或冲实作为复核条件，不换算唯一日期。',
        if (!selected.isChanging) '用神未明动，先以现实进展复核，不从爻位推定天数。',
      ],
      limitations: const [
        '本实现为锁定版本的暂行规则实现，不声称唯一传统权威。',
        '盘面结构与规则证据不等同于现实事件、确定结果或成功概率。',
        '应期仅保留条件，不把爻位、地支或卦数换算为唯一日期。',
      ],
    );
  }
}

List<LiuyaoHiddenSpirit> _hiddenSpirits({
  required String mainHexagram,
  required String palace,
  required String palaceElement,
  required List<LiuyaoLineFact> lines,
  required List<String> voidBranches,
}) {
  final homeHexagram = _palaces[palace]!.first;
  if (homeHexagram == mainHexagram) return const [];
  final visibleRelatives = lines.map((line) => line.sixRelative).toSet();
  final homeBranches = _najiaForHexagram(homeHexagram);
  return homeBranches.indexed
      .map((entry) {
        final position = entry.$1 + 1;
        final branch = entry.$2;
        final element = _branchElements[branch]!;
        final relative = _relative(palaceElement, element);
        final covering = lines[entry.$1];
        return LiuyaoHiddenSpirit(
          position: position,
          sourcePalace: palace,
          sourceHexagram: homeHexagram,
          sourceLinePosition: position,
          sixRelative: relative,
          branch: branch,
          element: element,
          isVoid: voidBranches.contains(branch),
          coveringLinePosition: covering.position,
          coveringSixRelative: covering.sixRelative,
          coveringBranch: covering.branch,
          coveringElement: covering.element,
        );
      })
      .where((spirit) => !visibleRelatives.contains(spirit.sixRelative))
      .toList(growable: false);
}

String _hexagram(List<bool> lines) {
  if (lines.length != 6) throw const FormatException('Six lines required.');
  final lower = _trigramName(lines.sublist(0, 3));
  final upper = _trigramName(lines.sublist(3, 6));
  final name = _hexagrams['$upper/$lower'];
  if (name == null) throw const FormatException('Unknown hexagram.');
  return name;
}

String _trigramName(List<bool> bits) {
  final key = bits.map((value) => value ? '1' : '0').join();
  final value = _trigrams[key];
  if (value == null) throw const FormatException('Unknown trigram.');
  return value;
}

List<String> _najia(List<bool> lines) {
  final lower = _trigramName(lines.sublist(0, 3));
  final upper = _trigramName(lines.sublist(3, 6));
  return [..._lowerNajia[lower]!, ..._upperNajia[upper]!];
}

List<String> _najiaForHexagram(String name) {
  final entry = _hexagrams.entries.firstWhere(
    (entry) => entry.value == name,
    orElse: () => throw FormatException('Unknown hexagram: $name'),
  );
  final parts = entry.key.split('/');
  return [..._lowerNajia[parts[1]]!, ..._upperNajia[parts[0]]!];
}

(String, int) _palaceFor(String name) {
  for (final entry in _palaces.entries) {
    final index = entry.value.indexOf(name);
    if (index >= 0) return (entry.key, index);
  }
  throw FormatException('No palace for $name.');
}

int _sexagenaryDayIndex(DateTime local) {
  var year = local.year;
  var month = local.month;
  if (month <= 2) {
    year -= 1;
    month += 12;
  }
  final a = year ~/ 100;
  final b = 2 - a + a ~/ 4;
  final julian =
      (365.25 * (year + 4716)).floor() +
      (30.6001 * (month + 1)).floor() +
      local.day +
      b -
      1524;
  return (julian + 49) % 60;
}

String _monthBranch(DateTime instantUtc) {
  // 月建以十二节的实际太阳黄经为界：立春 315° 起寅月，每 30° 换月。
  // 使用 UTC 瞬时计算，避免把节气日的 00:00 当成整日边界。
  final longitude = _sunApparentLongitude(instantUtc.toUtc());
  final index = (_normalizeDegrees(longitude - 315) / 30).floor();
  return const [
    '寅',
    '卯',
    '辰',
    '巳',
    '午',
    '未',
    '申',
    '酉',
    '戌',
    '亥',
    '子',
    '丑',
  ][index];
}

double _sunApparentLongitude(DateTime instantUtc) {
  final julianDay =
      instantUtc.millisecondsSinceEpoch / Duration.millisecondsPerDay +
      2440587.5;
  final t = (julianDay - 2451545.0) / 36525;
  final meanLongitude = _normalizeDegrees(
    280.46646 + 36000.76983 * t + 0.0003032 * t * t,
  );
  final meanAnomaly = _normalizeDegrees(
    357.52911 + 35999.05029 * t - 0.0001537 * t * t,
  );
  final anomalyRadians = meanAnomaly * math.pi / 180;
  final equation =
      (1.914602 - 0.004817 * t - 0.000014 * t * t) * math.sin(anomalyRadians) +
      (0.019993 - 0.000101 * t) * math.sin(2 * anomalyRadians) +
      0.000289 * math.sin(3 * anomalyRadians);
  final omega = (125.04 - 1934.136 * t) * math.pi / 180;
  return _normalizeDegrees(
    meanLongitude + equation - 0.00569 - 0.00478 * math.sin(omega),
  );
}

double _normalizeDegrees(double value) => ((value % 360) + 360) % 360;

List<String> _voidBranches(int dayIndex) {
  final branchIndex = dayIndex % 12;
  final stemIndex = dayIndex % 10;
  final start = (branchIndex - stemIndex) % 12;
  return [_branches[(start + 10) % 12], _branches[(start + 11) % 12]];
}

List<String> _sixGods(String stem) {
  const all = ['青龙', '朱雀', '勾陈', '螣蛇', '白虎', '玄武'];
  final start = const {
    '甲': 0,
    '乙': 0,
    '丙': 1,
    '丁': 1,
    '戊': 2,
    '己': 3,
    '庚': 4,
    '辛': 4,
    '壬': 5,
    '癸': 5,
  }[stem]!;
  return List.generate(6, (index) => all[(start + index) % 6]);
}

String _seasonState(String element, String monthBranch) {
  final month = _branchElements[monthBranch]!;
  if (month == element) return '旺';
  if (_generates(month, element)) return '相';
  if (_generates(element, month)) return '休';
  if (_controls(element, month)) return '囚';
  return '死';
}

String _relative(String palace, String line) {
  if (palace == line) return '兄弟';
  if (_controls(palace, line)) return '妻财';
  if (_generates(palace, line)) return '子孙';
  if (_controls(line, palace)) return '官鬼';
  return '父母';
}

List<String> _changeRelations(
  String originalElement,
  String changedElement,
  String originalBranch,
  String changedBranch,
  bool changedIsVoid,
) {
  final values = <String>[];
  if (_clash[originalBranch] == changedBranch) values.add('回头冲');
  if (_generates(changedElement, originalElement)) {
    values.add('回头生');
  } else if (_controls(changedElement, originalElement)) {
    values.add('回头克');
  } else if (changedElement == originalElement) {
    values.add('比和');
  } else if (_generates(originalElement, changedElement)) {
    values.add('化泄');
  } else {
    values.add('化耗');
  }
  if (_advancing[originalBranch] == changedBranch) values.add('化进神');
  if (_retreating[originalBranch] == changedBranch) values.add('化退神');
  if (changedIsVoid) values.add('化空');
  return List.unmodifiable(values);
}

bool _generates(String source, String target) => _generation[source] == target;
bool _controls(String source, String target) => _control[source] == target;

String _elementGenerating(String target) =>
    _generation.entries.firstWhere((entry) => entry.value == target).key;
String _elementControlling(String target) =>
    _control.entries.firstWhere((entry) => entry.value == target).key;

String _canonicalJson(Object? value) {
  Object? normalize(Object? item) {
    if (item is Map) {
      final keys = item.keys.map((key) => key.toString()).toList()..sort();
      return {for (final key in keys) key: normalize(item[key])};
    }
    if (item is List) return item.map(normalize).toList(growable: false);
    return item;
  }

  return jsonEncode(normalize(value));
}

Map<String, dynamic> _object(Object? value, String label) {
  if (value is! Map) throw FormatException('$label must be an object.');
  return value.map((key, value) => MapEntry(key.toString(), value));
}

void _requireKeys(
  Map<String, dynamic> value,
  Set<String> allowed, {
  Set<String>? required,
}) {
  final actual = value.keys.toSet();
  if (actual.difference(allowed).isNotEmpty ||
      (required ?? allowed).difference(actual).isNotEmpty) {
    throw const FormatException('Canonical Liuyao fields are inconsistent.');
  }
}

const _stems = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const _branches = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const _branchElements = {
  '子': '水',
  '丑': '土',
  '寅': '木',
  '卯': '木',
  '辰': '土',
  '巳': '火',
  '午': '火',
  '未': '土',
  '申': '金',
  '酉': '金',
  '戌': '土',
  '亥': '水',
};
const _trigramElements = {
  '乾': '金',
  '兑': '金',
  '离': '火',
  '震': '木',
  '巽': '木',
  '坎': '水',
  '艮': '土',
  '坤': '土',
};
const _generation = {'木': '火', '火': '土', '土': '金', '金': '水', '水': '木'};
const _control = {'木': '土', '土': '水', '水': '火', '火': '金', '金': '木'};
const _clash = {
  '子': '午',
  '午': '子',
  '丑': '未',
  '未': '丑',
  '寅': '申',
  '申': '寅',
  '卯': '酉',
  '酉': '卯',
  '辰': '戌',
  '戌': '辰',
  '巳': '亥',
  '亥': '巳',
};
const _advancing = {
  '亥': '子',
  '寅': '卯',
  '巳': '午',
  '申': '酉',
  '丑': '辰',
  '辰': '未',
  '未': '戌',
};
const _retreating = {
  '子': '亥',
  '卯': '寅',
  '午': '巳',
  '酉': '申',
  '辰': '丑',
  '未': '辰',
  '戌': '未',
};
const _trigrams = {
  '111': '乾',
  '110': '兑',
  '101': '离',
  '100': '震',
  '011': '巽',
  '010': '坎',
  '001': '艮',
  '000': '坤',
};
const _lowerNajia = {
  '乾': ['子', '寅', '辰'],
  '兑': ['巳', '卯', '丑'],
  '离': ['卯', '丑', '亥'],
  '震': ['子', '寅', '辰'],
  '巽': ['丑', '亥', '酉'],
  '坎': ['寅', '辰', '午'],
  '艮': ['辰', '午', '申'],
  '坤': ['未', '巳', '卯'],
};
const _upperNajia = {
  '乾': ['午', '申', '戌'],
  '兑': ['亥', '酉', '未'],
  '离': ['酉', '未', '巳'],
  '震': ['午', '申', '戌'],
  '巽': ['未', '巳', '卯'],
  '坎': ['申', '戌', '子'],
  '艮': ['戌', '子', '寅'],
  '坤': ['丑', '亥', '酉'],
};
const _hexagrams = {
  '乾/乾': '乾为天',
  '乾/兑': '天泽履',
  '乾/离': '天火同人',
  '乾/震': '天雷无妄',
  '乾/巽': '天风姤',
  '乾/坎': '天水讼',
  '乾/艮': '天山遁',
  '乾/坤': '天地否',
  '兑/乾': '泽天夬',
  '兑/兑': '兑为泽',
  '兑/离': '泽火革',
  '兑/震': '泽雷随',
  '兑/巽': '泽风大过',
  '兑/坎': '泽水困',
  '兑/艮': '泽山咸',
  '兑/坤': '泽地萃',
  '离/乾': '火天大有',
  '离/兑': '火泽睽',
  '离/离': '离为火',
  '离/震': '火雷噬嗑',
  '离/巽': '火风鼎',
  '离/坎': '火水未济',
  '离/艮': '火山旅',
  '离/坤': '火地晋',
  '震/乾': '雷天大壮',
  '震/兑': '雷泽归妹',
  '震/离': '雷火丰',
  '震/震': '震为雷',
  '震/巽': '雷风恒',
  '震/坎': '雷水解',
  '震/艮': '雷山小过',
  '震/坤': '雷地豫',
  '巽/乾': '风天小畜',
  '巽/兑': '风泽中孚',
  '巽/离': '风火家人',
  '巽/震': '风雷益',
  '巽/巽': '巽为风',
  '巽/坎': '风水涣',
  '巽/艮': '风山渐',
  '巽/坤': '风地观',
  '坎/乾': '水天需',
  '坎/兑': '水泽节',
  '坎/离': '水火既济',
  '坎/震': '水雷屯',
  '坎/巽': '水风井',
  '坎/坎': '坎为水',
  '坎/艮': '水山蹇',
  '坎/坤': '水地比',
  '艮/乾': '山天大畜',
  '艮/兑': '山泽损',
  '艮/离': '山火贲',
  '艮/震': '山雷颐',
  '艮/巽': '山风蛊',
  '艮/坎': '山水蒙',
  '艮/艮': '艮为山',
  '艮/坤': '山地剥',
  '坤/乾': '地天泰',
  '坤/兑': '地泽临',
  '坤/离': '地火明夷',
  '坤/震': '地雷复',
  '坤/巽': '地风升',
  '坤/坎': '地水师',
  '坤/艮': '地山谦',
  '坤/坤': '坤为地',
};
const _palaces = {
  '乾': ['乾为天', '天风姤', '天山遁', '天地否', '风地观', '山地剥', '火地晋', '火天大有'],
  '坎': ['坎为水', '水泽节', '水雷屯', '水火既济', '泽火革', '雷火丰', '地火明夷', '地水师'],
  '艮': ['艮为山', '山火贲', '山天大畜', '山泽损', '火泽睽', '天泽履', '风泽中孚', '风山渐'],
  '震': ['震为雷', '雷地豫', '雷水解', '雷风恒', '地风升', '水风井', '泽风大过', '泽雷随'],
  '巽': ['巽为风', '风天小畜', '风火家人', '风雷益', '天雷无妄', '火雷噬嗑', '山雷颐', '山风蛊'],
  '离': ['离为火', '火山旅', '火风鼎', '火水未济', '山水蒙', '风水涣', '天水讼', '天火同人'],
  '坤': ['坤为地', '地雷复', '地泽临', '地天泰', '雷天大壮', '泽天夬', '水天需', '水地比'],
  '兑': ['兑为泽', '泽水困', '泽地萃', '泽山咸', '水山蹇', '地山谦', '雷山小过', '雷泽归妹'],
};
const _palaceStages = ['首卦', '一世', '二世', '三世', '四世', '五世', '游魂', '归魂'];
const _worldPositions = [6, 1, 2, 3, 4, 5, 4, 3];
