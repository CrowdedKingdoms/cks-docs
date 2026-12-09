// LanternPlayer.h
UPROPERTY(EditDefaultsOnly, Category = "Lantern")
TObjectPtr<UAudioBus> SpeakerBus;

UFUNCTION(BlueprintCallable, Category = "Lantern")
void HearVillageOverSpeakers();

// LanternPlayer.cpp
#include "Subsystem/CrowdySDKSubsystem.h"
#include "LanternGameInstance.h"

void ALanternPlayer::HearVillageOverSpeakers()
{
	// The square's speakers are Audio Components playing a Source Bus that reads SpeakerBus; the village plays only there.
	const int64 Village = GetGameInstance<ULanternGameInstance>()->GetVillageChannelId();
	UCrowdySDKSubsystem* Sdk = GetGameInstance()->GetSubsystem<UCrowdySDKSubsystem>();
	Sdk->StartChannelVoice(Village, ECrowdyChannelVoiceMode::Listen);
	Sdk->SetVoiceChannelBusSend(Village, SpeakerBus, 1.f, true);
}
