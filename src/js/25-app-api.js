window.__app = {get S(){return S;}, slotSplit:slotSplit, heroModeTot:heroModeTot, pickOrderFit:pickOrderFit, myMode:myMode, oppMode:oppMode, prebanEffect:prebanEffect, prebanCtx:prebanCtx, oppPlan:oppPlan, oppNext:oppNext, oppThreats:oppThreats, myDoublePos:myDoublePos, dpPartnerBest:dpPartnerBest, slotRank:slotRank, get recs(){return RECS;}, H:H, LIST:LIST, get total(){return LIST.length;}, applyCode:applyCode, renderAll:renderAll, get step(){return activeStep();}, clearSlot:clearSlot, setActive:setActive, get hist(){return HIST.length;}, skillMatch:skillMatch, skillThreat:skillThreat, ski:ski, skif:skif, fixedScore:fixedScore, carryScore:carryScore, carryBits:carryBits, carryAnswer:carryAnswer, lateCarryOf:lateCarryOf, mechTags:mechTags, burstPoint:burstPoint, caseThinness:caseThinness, banCandidates:banCandidates, setEstimate:setEstimate, get MS(){return MS;},
  /* v4.28 : 장비·아티팩트 데이터/헬퍼 노출(검증 하네스용) */
  get EQD(){return EQD;}, get EQB(){return EQB;}, get EQS(){return EQS;}, get EQA(){return EQA;},
  eqCardRows:eqCardRows, eqWarnLine:eqWarnLine, eqFxOf:eqFxOf, eqComboTxt:eqComboTxt, eqArtKo:eqArtKo,
    saveDraft:saveDraft, loadDraft:loadDraft, clearDraft:clearDraft, get DKEY(){return DKEY;}, stageBadge:stageBadge, stepNav:stepNav, get compact(){return COMPACT;}, syncCompact:syncCompact, battlePlan:battlePlan, battlePlanHTML:battlePlanHTML, briefFrom:briefFrom, briefHTML:briefHTML, soulOf:soulOf, keyWord:keyWord, killTag:killTag, get SOULB(){return SOULB;}, get CTR_FIX(){return CTR_FIX;}, save:save, get FULL(){return FULL;}, applyFullData:applyFullData, syncHeroMeta:syncHeroMeta, get STATS_FIX(){return STATS_FIX;}, hasGimmick:hasGimmick, ctrW:ctrW, guidePlan:guidePlan, artPick:artPick, artThreat:artThreat, topArt:topArt, ART:ART, SKKO:SKKO, stripImmortal:stripImmortal, shareIgnore:shareIgnore, immDep:immDep, spdOf:spdOf, slotOf:slotOf, slotK:slotK, findSlot:findSlot, myFinal4:myFinal4, oppFinal4:oppFinal4, focusActiveSlot:focusActiveSlot, slotLabel:slotLabel,
    scorePreban:scorePreban, scoreOppPre:scoreOppPre, preSplitFor:preSplitFor, preBanPct:preBanPct, prePairN:prePairN, recentPickPct:recentPickPct, recentWin:recentWin, recentBanPct:recentBanPct,
    scoreBan:scoreBan, banThreat:banThreat, banToRec:banToRec, tagEdges:tagEdges, muWR:muWR, banTargets:banTargets, roleOf:roleOf, get EXTRA(){return EXTRA;},
    pStat:pStat, get FIT(){return FIT;}, setFit:function(v){ FIT.on=!!v; try{localStorage.setItem('e7rta.fit', FIT.on?'1':'0');}catch(e){} renderFit(); renderAll(); },
    winAdd:winAdd, teamContrib:teamContrib, winLift:winLift, pickWin:pickWin,
    calRaw:calRaw, calEstimate:calEstimate, get CAL(){return CAL;}, get caseInfo(){return CASE;},
    playerBadge:playerBadge, speedThreat:speedThreat, antiSpeed:antiSpeed, speedProfile:speedProfile, speedPenalty:speedPenalty, isPureOpener:isPureOpener, effSpd:effSpd, deckThreat:deckThreat, fireOf:fireOf, fireStatus:fireStatus, fireCount:fireCount, aceInfo:aceInfo, myCore:myCore, scorePick:scorePick, caseDraft:caseDraft, caseScoreOf:caseScoreOf, bypassOf:bypassOf, mainFire:mainFire, gimmickWall:gimmickWall, get MDB(){return MDB;}, get RMDB(){return RMDB;}, get RCN(){return RCN;}, get player(){return playerStats;}, get SKP(){return SKP;}, skHas:skHas, skSkill:skSkill, skSkillLabel:skSkillLabel, elDiff:elDiff, skillClash:skillClash, elementClash:elementClash, targetRank:targetRank, skPassive:skPassive, skF:skF, targetReason:targetReason, turnPlan:turnPlan, get fitOn(){return fitOn();}, roleModel:roleModel, rmCombo:rmCombo, rmTriple:rmTriple, rmPrebanN:rmPrebanN, rmModels:rmModels, DEFAULT_UNOWNED:DEFAULT_UNOWNED, applyDefaultUnowned:applyDefaultUnowned, get missing(){return S.missing;}, patch:patOf, get PATD(){return PATD;}, setTab:setTab, get tab(){return TAB;}, teamEstimate:teamEstimate, renderMobCheck:renderMobCheck, renderMobBar:renderMobBar, mobTurn:mobTurn,
    openHist:openHist, exitHist:exitHist, histApply:histApply, histRecs:computeRecsAt, renderHist:renderHist, stateBeforeStep:stateBeforeStep,
    get histView(){return HISTVIEW;}, formationPlan:formationPlan, placeLine:placeLine, formationFit:formationFit, condPick:condPick, skillHasAny:skillHasAny, fPref:fPref, fKit:fKit, condOf:condOf, hasCond:hasCond, condLine:condLine, condRowHTML:condRowHTML, get FORM(){return FORM;},
    logCfg:logCfg, logSaveCfg:logSaveCfg, logPayload:logPayload, applyRecord:applyRecord,
    uploadDraft:uploadDraft, logTest:logTest, logList:logList, logLoad:logLoad, openLog:openLog, closeLog:closeLog,
    logFileName:logFileName, logRepoParts:logRepoParts, logCodeOf:logCodeOf, get LOG_LIST(){return LOG_LIST;},
    calDisplay:calDisplay, banShowPct:banShowPct, blendFinalEst:blendFinalEst,
    /* v4.32 검증용 노출 — 두 표 합산 조회·MU 교정·조합 상성·노출 리스크 */
    h2hPair:h2hPair, coPair:coPair, muTrue:muTrue, muRaw:muRaw, get DBS(){return DBS;}, mergedShare:mergedShare,
    compMatchup:compMatchup, exposureRisk:exposureRisk, caseGate:caseGate, revDep:revDep, globalReviveBlock:globalReviveBlock,
    elemBonusOf:elemBonusOf, speedCapOf:speedCapOf, isOpenerCard:isOpenerCard, punishers:punishers, get WSHM(){return WSHM;},
    /* v4.33 검증용 노출 — 따라하기 가이드(소울번 O/X · 상황별 킬 판단) */
    followPlan:followPlan, followHTML:followHTML, soulBranch:soulBranch, soulWhyLine:soulWhyLine,
    soulOpening:soulOpening, foeDanger:foeDanger, deathTrap:deathTrap, turnOrderAll:turnOrderAll, followKill:followKill,
    /* v4.34 검증용 노출 — 상대 패시브 반응 축(추가 턴·비공격·추가타/반격) */
    followReact:followReact, xtReactFoe:xtReactFoe, naReactFoe:naReactFoe, addReactFoe:addReactFoe,
    myXtraSkills:myXtraSkills, xtAltSlot:xtAltSlot, xtTabooLine:xtTabooLine, keepKeyword:keepKeyword, noteOf:noteOf,
    /* v4.35 검증용 노출 — 일일 실전 지표(RMDB→MDB) 게산 */
    value:value, statLine:statLine, dstPick:dstPick, dstWin:dstWin, dstAll:dstAll, dstOf:dstOf, get DST(){return DST;},
    /* v4.36 검증용 노출 — 엘비라(c2148) 상성·카운터 교정 */
    ELVIRA_CODE:ELVIRA_CODE, elvTable:elvTable, elvVs:elvVs, elvWeak:elvWeak, elvStrong:elvStrong, elvWeakN:elvWeakN,
    elvFollow:elvFollow, elvTabooLine:elvTabooLine, elvCleansers:elvCleansers, ctrOffHit:ctrOffHit,
    CTR_OFF_FIX:CTR_OFF_FIX, CTR_DROP:CTR_DROP, get META(){return META;},
    /* v4.37 검증용 노출 — 지속피해 조건부(슈니엘)·화력 공백 */
    dotTable:dotTable, dotSrc:dotSrc, dotPress:dotPress, dotGateOf:dotGateOf, DOT_TRIG:DOT_TRIG, get SKD(){return SKD;},
    /* v4.38 검증용 노출 — 프리밴 가용률·카운터 실전 게이트·최종 밴 열세 축 */
    pbAvail:pbAvail, pbAvailScale:pbAvailScale, ctrRealScale:ctrRealScale, teamWideWeak:teamWideWeak,
    /* v4.39 검증용 노출 — 느슨한 폴백 소표본 상한·속도/행게 의존 전수·엘비라 투지 봉인 */
    caseSampleCap:caseSampleCap, tempoDep:tempoDep, tempoDepTable:tempoDepTable,
    fzDep:fzDep, fzDepTable:fzDepTable, fzVs1148:fzVs1148, fzWeak1148:fzWeak1148, mergedShare:mergedShare,
    get DDP(){return DDP;}, ddOf:ddOf, get CTR_REAL(){return {minN:CTR_REAL_MIN_N, full:CTR_REAL_FULL, zero:CTR_REAL_ZERO};},
    dataEvidence:dataEvidence, theoryCap:theoryCap, slotRoleFit:slotRoleFit, banResilience:banResilience, planBOf:planBOf, THEO_K:THEO_K, THEO_N_FULL:THEO_N_FULL,
    /* v4.41 검증용 노출 — 화력 등급 단일화·5픽 최종 밴 이후 4:4·부활 봉쇄 */
    fireGrade:fireGrade, fireComp:fireComp, FIRE_TARGET:FIRE_TARGET,
    postBanEstOf:postBanEstOf, blendPostBan:blendPostBan, roleShort:roleShort, roleLabel:roleLabel,
    /* v5.0 검증용 노출 — 실전 학습 모델·영웅 빌드 */
    get LM(){return LM;}, get HB(){return HB;}, lmWin:lmWin, lmLogit:lmLogit, lmDelta:lmDelta, lmMatchup:lmMatchup, lmMatchupHTML:lmMatchupHTML, hbCardHTML:hbCardHTML, hbSpd:hbSpd, hbNewHeroes:hbNewHeroes, hbChanges:hbChanges};
})();
