import React, { useMemo, useState, useEffect } from "react";
import {
  View, Text, StyleSheet, FlatList, Image, TouchableOpacity, TextInput,
  Modal, StatusBar, SafeAreaView, ActivityIndicator, Alert, ScrollView,
  Dimensions
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import * as MediaLibrary from "expo-media-library";
import * as FileSystem from "expo-file-system/legacy";
import mobileAds, { BannerAd, BannerAdSize, InterstitialAd, AdEventType, TestIds } from "react-native-google-mobile-ads";

const WIDTH = Dimensions.get("window").width;
const GAP = 12;
const CARD_WIDTH = (WIDTH - 40 - GAP) / 2;

// Use images you own, have licensed, or are explicitly permitted to redistribute.
// These sample Unsplash image URLs are for the starter/demo catalogue only.
const WALLPAPERS = [
  {id:"1", title:"Alpine Morning", category:"Nature", image:"https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=900&q=85", color:"#4E6C78"},
  {id:"2", title:"Golden Horizon", category:"Nature", image:"https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=900&q=85", color:"#9B7653"},
  {id:"3", title:"Midnight Drive", category:"Cars", image:"https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=900&q=85", color:"#3C414B"},
  {id:"4", title:"Supercar Mood", category:"Cars", image:"https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=900&q=85", color:"#59616C"},
  {id:"5", title:"Open Road", category:"Bikes", image:"https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=900&q=85", color:"#6A5949"},
  {id:"6", title:"Mountain Ride", category:"Bikes", image:"https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=900&q=85", color:"#455A64"},
  {id:"7", title:"Wild Beauty", category:"Animals", image:"https://images.unsplash.com/photo-1546182990-dffeafbe841d?w=900&q=85", color:"#6C795B"},
  {id:"8", title:"Ocean Blue", category:"Nature", image:"https://images.unsplash.com/photo-1500375592092-40eb2168fd21?w=900&q=85", color:"#367B8D"},
  {id:"9", title:"Minimal Form", category:"Abstract", image:"https://images.unsplash.com/photo-1550859492-d5da9d8e45f3?w=900&q=85", color:"#665B83"},
  {id:"10", title:"Desert Dunes", category:"Nature", image:"https://images.unsplash.com/photo-1509316785289-025f5b846b35?w=900&q=85", color:"#B58A61"},
  {id:"11", title:"City Lights", category:"Abstract", image:"https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=900&q=85", color:"#39445E"},
  {id:"12", title:"Forest Calm", category:"Nature", image:"https://images.unsplash.com/photo-1448375240586-882707db888b?w=900&q=85", color:"#526B55"}
];

const CATEGORIES = ["All", "Nature", "Cars", "Bikes", "Animals", "Abstract"];
const BANNER_ID = __DEV__ ? TestIds.BANNER : "ca-app-pub-1327116228460366/4572906928";
const INTERSTITIAL_ID = __DEV__ ? TestIds.INTERSTITIAL : "ca-app-pub-1327116228460366/5858068435";
const interstitial = InterstitialAd.createForAdRequest(INTERSTITIAL_ID, {
  requestNonPersonalizedAdsOnly: true
});

export default function App() {
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [favorites, setFavorites] = useState([]);
  const [selected, setSelected] = useState(null);
  const [tab, setTab] = useState("Explore");
  const [saving, setSaving] = useState(false);\n  const [interstitialReady, setInterstitialReady] = useState(false);\n  const [previewCloseCount, setPreviewCloseCount] = useState(0);

  useEffect(() => {
    mobileAds().initialize().catch(() => {});
    const loaded = interstitial.addAdEventListener(AdEventType.LOADED, () => setInterstitialReady(true));
    const closed = interstitial.addAdEventListener(AdEventType.CLOSED, () => {
      setInterstitialReady(false);
      interstitial.load();
    });
    interstitial.load();
    return () => {
      loaded();
      closed();
    };
  }, []);

  const closePreview = () => {
    setSelected(null);
    const nextCount = previewCloseCount + 1;
    setPreviewCloseCount(nextCount);
    // Show an interstitial only after every fourth preview, never on every tap.
    if (nextCount % 4 === 0 && interstitialReady) {
      setInterstitialReady(false);
      interstitial.show().catch(() => interstitial.load());
    }
  };

  const visible = useMemo(() => {
    let list = tab === "Favorites" ? WALLPAPERS.filter(w => favorites.includes(w.id)) : WALLPAPERS;
    if (category !== "All" && tab !== "Favorites") list = list.filter(w => w.category === category);
    if (query.trim()) list = list.filter(w => (w.title + " " + w.category).toLowerCase().includes(query.toLowerCase()));
    return list;
  }, [category, query, tab, favorites]);

  const toggleFavorite = (id) => setFavorites(old => old.includes(id) ? old.filter(x => x !== id) : [...old, id]);

  const saveWallpaper = async (wallpaper) => {
    try {
      setSaving(true);
      const permission = await MediaLibrary.requestPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Permission needed", "Please allow photo access to save wallpapers.");
        return;
      }
      const fileUri = FileSystem.cacheDirectory + `wallora-${wallpaper.id}.jpg`;
      const downloaded = await FileSystem.downloadAsync(wallpaper.image, fileUri);
      await MediaLibrary.saveToLibraryAsync(downloaded.uri);
      Alert.alert("Saved successfully", "Wallpaper has been saved to your Photos/Gallery.");
    } catch (e) {
      Alert.alert("Unable to save", "Please check your internet connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const renderWallpaper = ({item}) => (
    <TouchableOpacity activeOpacity={0.88} style={styles.wallCard} onPress={() => setSelected(item)}>
      <Image source={{uri:item.image}} style={styles.wallImage} resizeMode="cover" />
      <TouchableOpacity style={styles.heart} onPress={() => toggleFavorite(item.id)}>
        <Text style={styles.heartText}>{favorites.includes(item.id) ? "♥" : "♡"}</Text>
      </TouchableOpacity>
      <View style={styles.cardShade}>
        <Text style={styles.wallTitle} numberOfLines={1}>{item.title}</Text>
        <Text style={styles.wallCategory}>{item.category}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <ExpoStatusBar style="light" />
      <StatusBar barStyle="light-content" backgroundColor="#10111A" />
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>WALLORA<Text style={styles.brandDot}>.</Text></Text>
          <Text style={styles.tagline}>Make your screen unforgettable</Text>
        </View>
        <View style={styles.proPill}><Text style={styles.proText}>HD • 4K</Text></View>
      </View>

      <View style={styles.searchWrap}>
        <Text style={styles.searchIcon}>⌕</Text>
        <TextInput value={query} onChangeText={setQuery} placeholder="Search wallpapers..." placeholderTextColor="#77798A" style={styles.search} />
        {!!query && <TouchableOpacity onPress={() => setQuery("")}><Text style={styles.clear}>×</Text></TouchableOpacity>}
      </View>

      <View style={styles.tabs}>
        {["Explore", "Favorites"].map(t => (
          <TouchableOpacity key={t} onPress={() => setTab(t)} style={[styles.tab, tab === t && styles.activeTab]}>
            <Text style={[styles.tabText, tab === t && styles.activeTabText]}>{t === "Favorites" ? "♥  Favorites" : "✦  Explore"}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === "Explore" && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
          {CATEGORIES.map(c => (
            <TouchableOpacity key={c} onPress={() => setCategory(c)} style={[styles.categoryChip, category === c && styles.categorySelected]}>
              <Text style={[styles.categoryText, category === c && styles.categoryTextSelected]}>{c}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle}>{tab === "Favorites" ? "Your collection" : "Discover wallpapers"}</Text>
        <Text style={styles.count}>{visible.length} wallpapers</Text>
      </View>

      <FlatList
        data={visible}
        keyExtractor={item => item.id}
        renderItem={renderWallpaper}
        numColumns={2}
        columnWrapperStyle={{gap:GAP}}
        contentContainerStyle={styles.grid}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={<View style={styles.empty}><Text style={styles.emptyTitle}>Nothing here yet</Text><Text style={styles.emptyText}>Try another search or save a favourite wallpaper.</Text></View>}
      />

      <View style={styles.adContainer}>
        <Text style={styles.adLabel}>ADVERTISEMENT</Text>
        <BannerAd unitId={BANNER_ID} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} requestOptions={{requestNonPersonalizedAdsOnly:true}} />
      </View>

      <Modal visible={!!selected} animationType="fade" onRequestClose={closePreview}>
        {selected && (
          <View style={styles.preview}>
            <Image source={{uri:selected.image}} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
            <View style={styles.previewOverlay} />
            <SafeAreaView style={styles.previewTop}>
              <TouchableOpacity style={styles.closeBtn} onPress={closePreview}><Text style={styles.closeText}>×</Text></TouchableOpacity>
              <TouchableOpacity style={styles.closeBtn} onPress={() => toggleFavorite(selected.id)}><Text style={styles.closeText}>{favorites.includes(selected.id) ? "♥" : "♡"}</Text></TouchableOpacity>
            </SafeAreaView>
            <View style={styles.previewBottom}>
              <Text style={styles.previewCategory}>{selected.category.toUpperCase()}  /  WALLORA COLLECTION</Text>
              <Text style={styles.previewTitle}>{selected.title}</Text>
              <TouchableOpacity disabled={saving} style={styles.downloadBtn} onPress={() => saveWallpaper(selected)}>
                {saving ? <ActivityIndicator color="#10111A" /> : <Text style={styles.downloadText}>↓   DOWNLOAD WALLPAPER</Text>}
              </TouchableOpacity>
              <Text style={styles.legalNote}>Images are demonstration content. Confirm redistribution rights before publishing.</Text>
            </View>
          </View>
        )}
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:{flex:1,backgroundColor:"#10111A"},
  header:{paddingHorizontal:20,paddingTop:12,paddingBottom:18,flexDirection:"row",justifyContent:"space-between",alignItems:"center"},
  brand:{fontSize:27,fontWeight:"900",letterSpacing:2.5,color:"#F6F3ED"},
  brandDot:{color:"#D7B879"},
  tagline:{fontSize:11,color:"#8D8E9C",letterSpacing:.4,marginTop:3},
  proPill:{borderWidth:1,borderColor:"#8F7449",paddingHorizontal:12,paddingVertical:7,borderRadius:20},
  proText:{color:"#D7B879",fontSize:10,fontWeight:"800",letterSpacing:1},
  searchWrap:{marginHorizontal:20,backgroundColor:"#1B1D29",borderRadius:14,height:48,flexDirection:"row",alignItems:"center",paddingHorizontal:14},
  searchIcon:{fontSize:25,color:"#A9AABC",marginRight:8},
  search:{flex:1,color:"#F6F3ED",fontSize:14},
  clear:{fontSize:22,color:"#A9AABC",paddingHorizontal:5},
  tabs:{flexDirection:"row",marginHorizontal:20,marginTop:18,borderBottomWidth:1,borderBottomColor:"#292B38"},
  tab:{paddingVertical:12,marginRight:24,borderBottomWidth:2,borderBottomColor:"transparent"},
  activeTab:{borderBottomColor:"#D7B879"},
  tabText:{color:"#858797",fontWeight:"600",fontSize:13},
  activeTabText:{color:"#F6F3ED"},
  categoryRow:{paddingHorizontal:20,paddingTop:15,paddingBottom:7,gap:8},
  categoryChip:{paddingHorizontal:15,paddingVertical:9,borderRadius:20,backgroundColor:"#1B1D29"},
  categorySelected:{backgroundColor:"#D7B879"},
  categoryText:{color:"#A7A8B4",fontSize:12,fontWeight:"600"},
  categoryTextSelected:{color:"#171821"},
  sectionHead:{paddingHorizontal:20,paddingTop:15,paddingBottom:12,flexDirection:"row",alignItems:"center",justifyContent:"space-between"},
  sectionTitle:{fontSize:17,color:"#F6F3ED",fontWeight:"800"},
  count:{fontSize:11,color:"#888A99"},
  grid:{paddingHorizontal:20,paddingBottom:12,gap:12},
  wallCard:{width:CARD_WIDTH,height:230,borderRadius:16,overflow:"hidden",backgroundColor:"#242635",marginBottom:0},
  wallImage:{width:"100%",height:"100%"},
  heart:{position:"absolute",right:10,top:10,width:34,height:34,borderRadius:17,backgroundColor:"rgba(12,13,20,.58)",alignItems:"center",justifyContent:"center"},
  heartText:{fontSize:20,color:"#F6F3ED"},
  cardShade:{position:"absolute",left:0,right:0,bottom:0,padding:12,backgroundColor:"rgba(8,9,15,.54)"},
  wallTitle:{color:"#FFFFFF",fontSize:13,fontWeight:"800"},
  wallCategory:{color:"#D7B879",fontSize:10,marginTop:3,fontWeight:"600"},
  empty:{alignItems:"center",padding:40},
  emptyTitle:{color:"#F6F3ED",fontSize:17,fontWeight:"700"},
  emptyText:{color:"#858797",fontSize:12,textAlign:"center",marginTop:7,lineHeight:18},
  adContainer:{alignItems:"center",backgroundColor:"#10111A",paddingTop:3,paddingBottom:2,borderTopWidth:1,borderTopColor:"#252735"},
  adLabel:{fontSize:8,color:"#555766",letterSpacing:1,marginBottom:2},
  preview:{flex:1,backgroundColor:"#10111A",justifyContent:"space-between"},
  previewOverlay:{...StyleSheet.absoluteFillObject,backgroundColor:"rgba(5,6,12,.22)"},
  previewTop:{paddingHorizontal:20,paddingTop:10,flexDirection:"row",justifyContent:"space-between"},
  closeBtn:{width:42,height:42,borderRadius:21,backgroundColor:"rgba(10,11,18,.65)",alignItems:"center",justifyContent:"center"},
  closeText:{fontSize:25,color:"#FFFFFF"},
  previewBottom:{padding:24,paddingBottom:34,backgroundColor:"rgba(9,10,17,.72)"},
  previewCategory:{fontSize:10,color:"#D7B879",fontWeight:"800",letterSpacing:1.3},
  previewTitle:{fontSize:28,color:"#FFFFFF",fontWeight:"900",marginTop:7,marginBottom:20},
  downloadBtn:{backgroundColor:"#D7B879",height:54,borderRadius:15,alignItems:"center",justifyContent:"center"},
  downloadText:{color:"#171821",fontWeight:"900",fontSize:13,letterSpacing:.7},
  legalNote:{color:"#B7B7C1",fontSize:9,textAlign:"center",marginTop:12,lineHeight:14}
});
